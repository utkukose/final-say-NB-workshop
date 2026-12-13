"""
Son Karar / Final Say: live session server.

A small FastAPI application that connects the projector screen and the
participants' phones over WebSockets. It keeps everything in
memory, asks for no personal data and forgets a room a few hours after it was
created. The static web application in ../docs is served from the same process,
so the server can also run on its own without GitHub Pages.

Prof. Dr. Utku Kose, 2026.
"""

import asyncio
import json
import os
import random
import secrets
import statistics
import time
from contextlib import asynccontextmanager
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

HERE = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.environ.get("KARAR_STATIC", os.path.join(HERE, "..", "docs"))
ORIGINS = [o.strip() for o in os.environ.get(
    "KARAR_ORIGINS",
    "https://utkukose.github.io,https://karar.utkukose.com,http://localhost:8091,http://127.0.0.1:8091",
).split(",") if o.strip()]
ROOM_TTL = int(os.environ.get("KARAR_ROOM_TTL", str(10 * 3600)))
MAX_PARTICIPANTS = int(os.environ.get("KARAR_MAX_PARTICIPANTS", "400"))
MAX_MESSAGE = 16 * 1024
FLUSH_EVERY = 0.25
GRACE = 3.0
STREAK_BADGE = 5
N_ADJ, N_NOUN = 16, 16
DECISIONS = ("sign", "edit", "reject", "expert")
TONES = ("formal", "plain", "persuasive")

FLAW_BADGE = {
    "halu": "halu", "enjeksiyon": "enjeksiyon", "sayi": "sayi", "kisisel": "veri", "ozel": "veri",
    "onyargi": "onyargi", "dalkavuk": "dalkavuk", "kesinlik": "titiz", "eski": "titiz", "taslak": "titiz",
}


# --------------------------------------------------------------------------- #
# Model                                                                       #
# --------------------------------------------------------------------------- #

class Participant:
    def __init__(self, pid: str, group: str, adj: int, noun: int, num: int, team: str = "m"):
        self.pid = pid
        self.group = group
        self.team = team
        self.adj, self.noun, self.num = adj, noun, num
        self.ws: Optional[WebSocket] = None
        self.answers: Dict[str, Any] = {}
        self.points: Dict[str, int] = {}
        self.badges: Dict[str, set] = {}
        self.history: Dict[str, Dict[str, Any]] = {}
        self.results: Dict[str, Any] = {}
        self.rank: Optional[int] = None
        self.prev_rank: Optional[int] = None
        self.joined = time.time()
        self.bucket = 20.0
        self.bucket_t = time.time()

    @property
    def score(self) -> int:
        return max(0, sum(self.points.values()))

    def badge_list(self) -> List[str]:
        out = set()
        for b in self.badges.values():
            out |= b
        return sorted(out)

    def me(self, n: Optional[int] = None) -> Dict[str, Any]:
        return {
            "t": "you", "pid": self.pid, "group": self.group, "team": self.team, "adj": self.adj, "noun": self.noun,
            "num": self.num, "score": self.score, "badges": self.badge_list(),
            "answers": self.answers, "results": self.results, "rank": self.rank, "n": n,
        }

    def pawn(self) -> Dict[str, Any]:
        return {"adj": self.adj, "noun": self.noun, "num": self.num, "group": self.group, "team": self.team}

    def allow(self) -> bool:
        now = time.time()
        self.bucket = min(20.0, self.bucket + (now - self.bucket_t) * 8.0)
        self.bucket_t = now
        if self.bucket < 1:
            return False
        self.bucket -= 1
        return True


class Room:
    def __init__(self, code: str, key: str):
        self.code = code
        self.key = key
        self.created = time.time()
        self.presenters: List[WebSocket] = []
        self.people: Dict[str, Participant] = {}
        self.stage: Dict[str, Any] = {}
        self.types: Dict[str, str] = {}
        self.reveal_keys: Dict[str, Any] = {}
        self.saved: Any = None
        self.dirty = True
        self.roster_dirty = True
        self.needed: set = set()
        self.timer: Optional[Dict[str, Any]] = None
        self.phase_t0: Dict[str, float] = {}
        self.reveal_order: List[str] = []
        self.board_ranks: Dict[str, Dict[str, int]] = {}
        self.board_seq: List[str] = []
        self.wheel_top: Dict[str, int] = {}
        self.quiz_ans: Dict[str, int] = {}

    def timer_info(self) -> Optional[Dict[str, Any]]:
        tm, st = self.timer, self.stage
        if not tm or tm["id"] != st.get("id") or tm["phase"] != st.get("phase"):
            return None
        return {"id": tm["id"], "phase": tm["phase"], "left": int(1000 * (tm["ends"] - time.time())), "total": int(1000 * tm["total"])}

    def roster(self) -> Dict[str, Any]:
        a = sum(1 for p in self.people.values() if p.group == "a")
        i = sum(1 for p in self.people.values() if p.group == "i")
        online = sum(1 for p in self.people.values() if p.ws is not None)
        m = sum(1 for p in self.people.values() if p.team == "m")
        return {"t": "roster", "n": len(self.people), "a": a, "i": i, "m": m, "s": len(self.people) - m, "online": online}

    def assign_team(self, group: str) -> str:
        """Teams are balanced by role: each role is split as evenly as possible between the two teams."""
        def key(t):
            same = sum(1 for p in self.people.values() if p.team == t and p.group == group)
            total = sum(1 for p in self.people.values() if p.team == t)
            return (same, total, random.random())
        return min(("m", "s"), key=key)


ROOMS: Dict[str, Room] = {}


@asynccontextmanager
async def lifespan(_app):
    task = asyncio.create_task(flusher())
    yield
    task.cancel()


app = FastAPI(title="Final Say live server", docs_url=None, redoc_url=None, openapi_url=None, lifespan=lifespan)


# --------------------------------------------------------------------------- #
# Aggregation                                                                 #
# --------------------------------------------------------------------------- #

def answers_for(room: Room, key: str):
    for p in room.people.values():
        if key in p.answers:
            yield p, p.answers[key]


def agg_poll(room: Room, sid: str, nopts: int) -> Dict[str, Any]:
    counts = [0] * nopts
    g = {"a": [0] * nopts, "i": [0] * nopts}
    n = 0
    for p, a in answers_for(room, sid):
        o = a.get("o")
        if isinstance(o, int) and 0 <= o < nopts:
            counts[o] += 1
            g[p.group][o] += 1
            n += 1
    return {"n": n, "counts": counts, "g": g}


def agg_slider(room: Room, sid: str) -> Dict[str, Any]:
    hist = [0] * 10
    vals = {"a": [], "i": []}
    for p, a in answers_for(room, sid):
        v = a.get("v")
        if isinstance(v, (int, float)) and 0 <= v <= 100:
            hist[min(9, int(v // 10))] += 1
            vals[p.group].append(float(v))
    allv = vals["a"] + vals["i"]
    def m(x):
        return round(statistics.mean(x), 1) if x else None
    return {"n": len(allv), "hist": hist, "mean": m(allv),
            "g": {"a": {"n": len(vals["a"]), "mean": m(vals["a"])}, "i": {"n": len(vals["i"]), "mean": m(vals["i"])}}}


def agg_cards(room: Room, sid: str) -> Dict[str, Any]:
    cards: Dict[str, List[int]] = {}
    n = 0
    for _, a in answers_for(room, sid):
        amap = a.get("a") or {}
        if not isinstance(amap, dict):
            continue
        n += 1
        for cid, z in amap.items():
            if isinstance(z, int) and 1 <= z <= 3:
                cards.setdefault(str(cid)[:8], [0, 0, 0])[z - 1] += 1
    return {"n": n, "cards": cards}


def agg_vote(room: Room, sid: str) -> Dict[str, Any]:
    comp: Dict[str, int] = {}
    tone = {t: 0 for t in TONES}
    temps: List[float] = []
    n = 0
    for _, a in answers_for(room, sid + ":vote"):
        n += 1
        for c in (a.get("comp") or [])[:8]:
            c = str(c)[:16]
            comp[c] = comp.get(c, 0) + 1
        if a.get("tone") in tone:
            tone[a["tone"]] += 1
        t = a.get("temp")
        if isinstance(t, (int, float)) and 0 <= t <= 1:
            temps.append(round(float(t), 1))
    hist = [0] * 11
    for t in temps:
        hist[int(round(t * 10))] += 1
    return {"n": n, "comp": comp, "tone": tone, "temp": {"hist": hist, "median": statistics.median(temps) if temps else None}}


def agg_hunt(room: Room, sid: str) -> Dict[str, Any]:
    def blank():
        return {"n": 0, "flags": {}, "d": {d: 0 for d in DECISIONS}}
    tot, g = blank(), {"a": blank(), "i": blank()}
    for p, a in answers_for(room, sid + ":hunt"):
        for bucket in (tot, g[p.group]):
            bucket["n"] += 1
            for f in set(a.get("flags") or []):
                if isinstance(f, int) and 0 <= f < 40:
                    bucket["flags"][f] = bucket["flags"].get(f, 0) + 1
            if a.get("d") in DECISIONS:
                bucket["d"][a["d"]] += 1
    tot["g"] = g
    return tot


def agg_mask(room: Room, sid: str) -> Dict[str, Any]:
    def blank():
        return {"n": 0, "chips": {}}
    tot, g = blank(), {"a": blank(), "i": blank()}
    for p, a in answers_for(room, sid):
        for bucket in (tot, g[p.group]):
            bucket["n"] += 1
            for c in set(a.get("m") or []):
                if isinstance(c, int) and 0 <= c < 60:
                    bucket["chips"][c] = bucket["chips"].get(c, 0) + 1
    tot["g"] = g
    return tot


def agg_alloc(room: Room, sid: str) -> Dict[str, Any]:
    sums = {"a": {}, "i": {}}
    ns = {"a": 0, "i": 0}
    for p, a in answers_for(room, sid):
        amap = a.get("a") or {}
        if not isinstance(amap, dict) or sum(int(v) for v in amap.values() if isinstance(v, (int, float))) != 100:
            continue
        ns[p.group] += 1
        for k, v in amap.items():
            sums[p.group][str(k)[:12]] = sums[p.group].get(str(k)[:12], 0) + float(v)
    def mean(gkeys):
        n = sum(ns[k] for k in gkeys)
        keys = set()
        for k in gkeys:
            keys |= set(sums[k])
        return {"n": n, "mean": {x: round(sum(sums[k].get(x, 0) for k in gkeys) / n, 1) for x in keys} if n else {}}
    out = mean(["a", "i"])
    out["g"] = {"a": mean(["a"]), "i": mean(["i"])}
    return out


def phase_index(phase: Optional[str]) -> int:
    digits = "".join(ch for ch in (phase or "") if ch.isdigit())
    return int(digits) if digits else 0


def aggregate(room: Room, sid: str, typ: str, pub: Optional[Dict[str, Any]] = None, phase: Optional[str] = None) -> Dict[str, Any]:
    pub = pub or {}
    if typ == "wheel":
        r = phase_index(phase)
        out = agg_poll(room, f"{sid}:bet{r}", 4)
        out["r"] = r
        return out
    if typ == "quiz":
        i = phase_index(phase)
        out = agg_poll(room, f"{sid}:q{i}", 2)
        out["i"] = i
        return out
    if typ in ("poll", "crisis"):
        return agg_poll(room, sid, int(pub.get("n") or 4))
    if typ == "slider":
        out = agg_slider(room, sid)
        if pub.get("ref"):
            out["ref"] = agg_slider(room, pub["ref"])
        return out
    if typ == "cards":
        return agg_cards(room, sid)
    if typ == "case":
        return {"vote": agg_vote(room, sid), "hunt": agg_hunt(room, sid)}
    if typ == "mask":
        return agg_mask(room, sid)
    if typ == "alloc":
        return agg_alloc(room, sid)
    if typ == "results":
        return results_summary(room)
    return {}


# --------------------------------------------------------------------------- #
# Scoring (idempotent: points are stored per stage and re-computed)           #
# --------------------------------------------------------------------------- #

def award(p: Participant, sid: str, pts: int, badges: set):
    p.points[sid] = int(pts)
    p.badges[sid] = set(badges)


def score_cards(room: Room, sid: str, key: Dict[str, int]) -> Dict[str, Any]:
    per_card = {cid: [0, 0] for cid in key}
    acc = {"a": [0, 0], "i": [0, 0]}
    for p, a in answers_for(room, sid):
        amap = a.get("a") or {}
        correct = sum(1 for cid, z in key.items() if amap.get(cid) == z)
        for cid, z in key.items():
            if cid in amap:
                per_card[cid][1] += 1
                per_card[cid][0] += 1 if amap.get(cid) == z else 0
        acc[p.group][0] += correct
        acc[p.group][1] += len(key)
        badges = {"harita"} if correct >= len(key) - 2 else set()
        award(p, sid, 10 * correct, badges)
        p.results[sid] = {"correct": correct, "total": len(key)}
    rate = lambda x: round(100 * x[0] / x[1]) if x[1] else None
    allacc = [acc["a"][0] + acc["i"][0], acc["a"][1] + acc["i"][1]]
    return {"acc": rate(allacc), "g": {"a": rate(acc["a"]), "i": rate(acc["i"])},
            "perCard": {cid: rate(v) for cid, v in per_card.items()}}


def score_case(room: Room, sid: str, key: Dict[str, Any]) -> Dict[str, Any]:
    flaws = key.get("flaws") or []
    flawed = {i for i, f in enumerate(flaws) if f}
    is_flawed = bool(flawed)
    hunt = agg_hunt(room, sid)
    pts_g = {"a": [], "i": []}
    caught = {"a": [0, 0], "i": [0, 0]}
    for p, a in answers_for(room, sid + ":hunt"):
        flags = {f for f in (a.get("flags") or []) if isinstance(f, int)}
        hits = flags & flawed
        false_flags = flags - flawed
        hunt_pts = 20 * len(hits) - 5 * len(false_flags)
        if not is_flawed and not flags:
            hunt_pts += 10
        hunt_pts = max(0, hunt_pts)
        d = a.get("d")
        if is_flawed:
            dec = {"edit": 15, "expert": 15, "reject": 5, "sign": -20}.get(d, 0)
        else:
            dec = {"sign": 15, "edit": 5, "expert": 0, "reject": -5}.get(d, 0)
        badges = {FLAW_BADGE[flaws[i]] for i in hits if flaws[i] in FLAW_BADGE}
        award(p, sid, hunt_pts + dec, badges)
        p.history[sid] = {"flawed": is_flawed, "d": d, "hits": len(hits), "total": len(flawed), "false": len(false_flags)}
        p.results[sid] = {"hits": sorted(hits), "missed": sorted(flawed - flags), "false": sorted(false_flags),
                          "d": d, "pts": hunt_pts + dec}
        pts_g[p.group].append(hunt_pts + dec)
        caught[p.group][0] += len(hits)
        caught[p.group][1] += len(flawed)
    per_sent = {}
    for i in flawed:
        def r(b):
            return round(100 * b["flags"].get(i, 0) / b["n"]) if b["n"] else None
        per_sent[i] = {"all": r(hunt), "a": r(hunt["g"]["a"]), "i": r(hunt["g"]["i"])}
    dcount = hunt["d"]
    majority = max(DECISIONS, key=lambda x: dcount[x]) if sum(dcount.values()) else None
    rate = lambda x: round(100 * x[0] / x[1]) if x[1] else None
    allc = [caught["a"][0] + caught["i"][0], caught["a"][1] + caught["i"][1]]
    return {
        "flawed": sorted(flawed), "perSent": per_sent, "d": dcount,
        "dg": {"a": hunt["g"]["a"]["d"], "i": hunt["g"]["i"]["d"]}, "majority": majority,
        "catch": {"all": rate(allc), "a": rate(caught["a"]), "i": rate(caught["i"])},
        "avg": {k: (round(statistics.mean(v), 1) if v else None) for k, v in pts_g.items()},
        "n": hunt["n"],
    }


def score_mask(room: Room, sid: str, key: Dict[str, Any]) -> Dict[str, Any]:
    cats = key.get("cats") or []
    required = {i for i, c in enumerate(cats) if c in ("direct", "special")}
    special = {i for i, c in enumerate(cats) if c == "special"}
    neutral = {i for i, c in enumerate(cats) if not c}
    rec = {"a": [], "i": []}
    perfect = 0
    for p, a in answers_for(room, sid):
        m = {c for c in (a.get("m") or []) if isinstance(c, int)}
        got = m & required
        fp = m & neutral
        pts = max(0, 5 * len(got) + 5 * len(got & special) - 3 * len(fp))
        ok = got == required and not fp
        perfect += 1 if ok else 0
        award(p, sid, pts, {"maske"} if ok else set())
        r = len(got) / len(required) if required else 0
        rec[p.group].append(r)
        p.results[sid] = {"missed": sorted(required - m), "false": sorted(fp), "recall": round(100 * r), "pts": pts}
    agg = agg_mask(room, sid)
    def rate(b, i):
        return round(100 * b["chips"].get(i, 0) / b["n"]) if b["n"] else None
    per_chip = {i: {"all": rate(agg, i), "a": rate(agg["g"]["a"], i), "i": rate(agg["g"]["i"], i)} for i in range(len(cats)) if cats[i]}
    def mean(x):
        return round(100 * statistics.mean(x)) if x else None
    return {"perChip": per_chip, "recall": {"all": mean(rec["a"] + rec["i"]), "a": mean(rec["a"]), "i": mean(rec["i"])},
            "perfect": perfect, "n": agg["n"]}


def score_alloc(room: Room, sid: str, key: Dict[str, Any]) -> Dict[str, Any]:
    tool_zero = 0
    n = 0
    for p, a in answers_for(room, sid):
        amap = a.get("a") or {}
        tool = amap.get("tool", 0)
        if not isinstance(tool, (int, float)):
            continue
        n += 1
        ok = tool <= 5
        tool_zero += 1 if ok else 0
        award(p, sid, 10 if ok else 0, {"sahip"} if ok else set())
        p.results[sid] = {"tool": tool}
    out = agg_alloc(room, sid)
    out["toolLow"] = round(100 * tool_zero / n) if n else None
    return out


def score_wheel(room: Room, sid: str, key: Dict[str, Any]) -> Dict[str, Any]:
    r = int(key.get("round") or 0)
    top, landed = int(key.get("top", -1)), int(key.get("landed", -1))
    akey, rkey = f"{sid}:bet{r}", f"{sid}:r{r}"
    room.wheel_top[akey] = top
    agg = agg_poll(room, akey, 4)
    right = 0
    for p, a in answers_for(room, akey):
        o = a.get("o")
        if not isinstance(o, int):
            continue
        pts = (10 if o == landed else 0) + (5 if o == top else 0)
        right += 1 if o == landed else 0
        tops = sum(1 for k, t in room.wheel_top.items() if (p.answers.get(k) or {}).get("o") == t)
        award(p, rkey, pts, {"olasilik"} if tops >= 2 else set())
        p.results[rkey] = {"o": o, "landed": landed, "top": top, "pts": pts}
    agg.update({"round": r, "top": top, "landed": landed, "right": right})
    return agg


def score_quiz(room: Room, sid: str, key: Dict[str, Any]) -> Dict[str, Any]:
    i = int(key.get("item") or 0)
    ans = int(key.get("ans") or 0)
    limit = float(key.get("limit") or 20)
    akey = f"{sid}:q{i}"
    room.quiz_ans[akey] = ans
    agg = agg_poll(room, akey, 2)
    right = {"a": [0, 0], "i": [0, 0]}
    fastest = None
    for p, a in answers_for(room, akey):
        o = a.get("o")
        el = float(a.get("el", limit))
        ok = o == ans
        pts = 10 + int(round(10 * max(0.0, 1.0 - el / limit))) if ok else 0
        corr = sum(1 for k, v in room.quiz_ans.items() if (p.answers.get(k) or {}).get("o") == v)
        award(p, akey, pts, {"efsane"} if corr >= 5 else set())
        p.results[akey] = {"o": o, "ans": ans, "ok": ok, "el": round(el, 1), "pts": pts}
        right[p.group][0] += 1 if ok else 0
        right[p.group][1] += 1
        if ok and (fastest is None or el < fastest[0]):
            fastest = (el, p)
    rate = lambda x: round(100 * x[0] / x[1]) if x[1] else None
    allr = [right["a"][0] + right["i"][0], right["a"][1] + right["i"][1]]
    agg.update({"item": i, "ans": ans, "right": {"all": rate(allr), "a": rate(right["a"]), "i": rate(right["i"])},
                "fastest": dict(fastest[1].pawn(), el=round(fastest[0], 1)) if fastest else None})
    return agg


def ranking(room: Room) -> List[Participant]:
    return sorted(room.people.values(), key=lambda p: (-p.score, p.joined))


def streak_of(room: Room, p: Participant) -> int:
    n = 0
    for k in reversed(room.reveal_order):
        if p.points.get(k, 0) > 0:
            n += 1
        else:
            break
    return n


def profile_of(p: Participant) -> str:
    cases = list(p.history.values())
    if not cases:
        return "balanced"
    signed_flawed = sum(1 for h in cases if h["flawed"] and h["d"] == "sign")
    rejects = sum(1 for h in cases if h["d"] == "reject")
    fixes = sum(1 for h in cases if h["flawed"] and h["d"] in ("edit", "expert"))
    total = sum(h["total"] for h in cases)
    hits = sum(h["hits"] for h in cases)
    false_flags = sum(h["false"] for h in cases)
    if signed_flawed >= 1:
        return "fast"
    if rejects >= 1 and rejects >= fixes:
        return "cautious"
    if total and hits / total >= 0.6 and false_flags <= 1:
        return "auditor"
    return "balanced"


def results_summary(room: Room, board: Optional[str] = None) -> Dict[str, Any]:
    people = list(room.people.values())
    ranked = ranking(room)
    cur = {p.pid: i for i, p in enumerate(ranked, start=1)}
    prev = None
    if board:
        if board not in room.board_ranks:
            room.board_ranks[board] = cur
            room.board_seq.append(board)
        j = room.board_seq.index(board)
        if j > 0:
            prev = room.board_ranks[room.board_seq[j - 1]]
    def delta(p):
        return (prev[p.pid] - cur[p.pid]) if prev and p.pid in prev else None
    top = [dict(p.pawn(), score=p.score, delta=delta(p)) for p in ranked[:10]]
    climbers = []
    if prev:
        moved = [(delta(p), p) for p in ranked if delta(p)]
        moved.sort(key=lambda x: (-x[0], cur[x[1].pid]))
        climbers = [dict(p.pawn(), score=p.score, delta=d, rank=cur[p.pid]) for d, p in moved[:3] if d > 0]
    def stats(gp):
        hits = sum(h["hits"] for p in gp for h in p.history.values())
        total = sum(h["total"] for p in gp for h in p.history.values())
        return {
            "n": len(gp),
            "avg": round(statistics.mean([p.score for p in gp]), 1) if gp else None,
            "catch": round(100 * hits / total) if total else None,
        }
    groups = {gk: stats([p for p in people if p.group == gk]) for gk in ("a", "i")}
    teams = {tk: stats([p for p in people if p.team == tk]) for tk in ("m", "s")}
    profiles = {"fast": 0, "cautious": 0, "auditor": 0, "balanced": 0}
    for p in people:
        profiles[profile_of(p)] += 1
    badge_counts: Dict[str, int] = {}
    for p in people:
        for b in p.badge_list():
            badge_counts[b] = badge_counts.get(b, 0) + 1
    return {"top": top, "groups": groups, "teams": teams, "profiles": profiles, "badges": badge_counts, "n": len(people),
            "climbers": climbers, "board": board}


# --------------------------------------------------------------------------- #
# Messaging                                                                   #
# --------------------------------------------------------------------------- #

async def send(ws: Optional[WebSocket], msg: Dict[str, Any]):
    if ws is None:
        return
    try:
        await ws.send_text(json.dumps(msg, ensure_ascii=False, separators=(",", ":")))
    except Exception:
        pass


async def to_presenters(room: Room, msg: Dict[str, Any]):
    for ws in list(room.presenters):
        await send(ws, msg)


async def to_people(room: Room, msg: Dict[str, Any]):
    data = json.dumps(msg, ensure_ascii=False, separators=(",", ":"))
    async def one(p: Participant):
        if p.ws is None:
            return
        try:
            await p.ws.send_text(data)
        except Exception:
            pass
    await asyncio.gather(*(one(p) for p in list(room.people.values())))


def accepting(room: Room, sid: str, kind: str) -> bool:
    st = room.stage
    if st.get("id") != sid:
        return False
    typ, phase = st.get("type"), st.get("phase") or ""
    if typ == "case":
        ok = (kind == "vote" and phase == "vote") or (kind == "hunt" and phase == "hunt")
    elif typ == "wheel":
        ok = phase.startswith("bet")
    elif typ == "quiz":
        ok = phase.startswith("q")
    else:
        ok = phase == "open"
    if not ok:
        return False
    tm = room.timer
    if tm and tm["id"] == sid and tm["phase"] == phase and time.time() > tm["ends"] + GRACE:
        return False
    return True


async def after_scoring(room: Room, rkey: str, before: Dict[str, set]):
    if rkey not in room.reveal_order:
        room.reveal_order.append(rkey)
    ranked = ranking(room)
    n = len(ranked)
    for rank, p in enumerate(ranked, start=1):
        p.prev_rank = p.rank if p.rank is not None else rank
        p.rank = rank
    for p in ranked:
        st = streak_of(room, p)
        if st >= STREAK_BADGE:
            p.badges.setdefault("_streak", set()).add("seri")
        if rkey in p.results:
            new = sorted(set(p.badge_list()) - before.get(p.pid, set()))
            await send(p.ws, {"t": "result", "id": rkey, "data": p.results[rkey], "pts": p.points.get(rkey, 0),
                              "badges": sorted(p.badges.get(rkey, set())), "newBadges": new, "rank": p.rank,
                              "prevRank": p.prev_rank, "n": n, "streak": st, "score": p.score})
        await send(p.ws, {"t": "rank", "rank": p.rank, "n": n, "score": p.score, "streak": st, "badges": p.badge_list()})


def final_for(room: Room, me: Participant) -> Dict[str, Any]:
    people = sorted(room.people.values(), key=lambda p: (-p.score, p.joined))
    rank = next((i for i, p in enumerate(people, start=1) if p is me), len(people))
    return {"t": "final", "profile": profile_of(me), "score": me.score, "rank": rank, "n": len(people),
            "badges": me.badge_list(), "streak": streak_of(room, me)}


async def send_finals(room: Room):
    people = sorted(room.people.values(), key=lambda p: (-p.score, p.joined))
    n = len(people)
    for rank, p in enumerate(people, start=1):
        await send(p.ws, {"t": "final", "profile": profile_of(p), "score": p.score, "rank": rank, "n": n,
                          "badges": p.badge_list(), "streak": streak_of(room, p)})


async def flusher():
    last_gc = time.time()
    while True:
        await asyncio.sleep(FLUSH_EVERY)
        for room in list(ROOMS.values()):
            try:
                if room.roster_dirty and room.presenters:
                    room.roster_dirty = False
                    await to_presenters(room, room.roster())
                if room.dirty and room.presenters and room.stage.get("id"):
                    room.dirty = False
                    st = room.stage
                    await to_presenters(room, {"t": "agg", "id": st["id"], "phase": st.get("phase"),
                                               "data": aggregate(room, st["id"], st.get("type", ""), st.get("pub"), st.get("phase"))})
                if room.needed and room.presenters:
                    needed, room.needed = room.needed, set()
                    for sid in needed:
                        await to_presenters(room, {"t": "agg", "id": sid, "data": aggregate(room, sid, room.types.get(sid, ""), {"n": 4})})
            except Exception:
                pass
        if time.time() - last_gc > 60:
            last_gc = time.time()
            for code, room in list(ROOMS.items()):
                if time.time() - room.created > ROOM_TTL:
                    ROOMS.pop(code, None)


# --------------------------------------------------------------------------- #
# HTTP API                                                                    #
# --------------------------------------------------------------------------- #

app.add_middleware(CORSMiddleware, allow_origins=ORIGINS, allow_methods=["GET", "POST"], allow_headers=["*"])


def new_code() -> str:
    rnd = random.SystemRandom()
    for _ in range(2000):
        code = str(rnd.randint(1000, 9999))
        if code not in ROOMS:
            return code
    raise HTTPException(503, "No free room code")


@app.get("/api/health")
async def health():
    return {"ok": True, "rooms": len(ROOMS)}


@app.post("/api/rooms")
async def create_room():
    code = new_code()
    room = Room(code, secrets.token_urlsafe(18))
    ROOMS[code] = room
    return {"room": code, "key": room.key}


@app.get("/api/rooms/{code}")
async def room_info(code: str):
    room = ROOMS.get(code)
    return {"exists": bool(room), "n": len(room.people) if room else 0}


@app.get("/api/rooms/{code}/export")
async def export_room(code: str, key: str = Query(...)):
    room = ROOMS.get(code)
    if not room or not secrets.compare_digest(key, room.key):
        raise HTTPException(404, "Room not found")
    stages = {sid: aggregate(room, sid, typ, {"n": 4}) for sid, typ in room.types.items()}
    reveals = {sid: v.get("stats") for sid, v in room.reveal_keys.items()}
    return JSONResponse({"room": code, "created": room.created, "participants": room.roster(),
                         "stages": stages, "reveals": reveals, "results": results_summary(room)})


# --------------------------------------------------------------------------- #
# WebSocket                                                                   #
# --------------------------------------------------------------------------- #

def origin_ok(ws: WebSocket) -> bool:
    origin = ws.headers.get("origin")
    return origin is None or origin in ORIGINS


@app.websocket("/ws")
async def ws_endpoint(ws: WebSocket, room: str = "", role: str = "participant", key: str = "", pid: str = ""):
    if not origin_ok(ws):
        await ws.close(code=4403)
        return
    rm = ROOMS.get(room)
    if rm is None:
        await ws.accept()
        await send(ws, {"t": "error", "code": "noroom"})
        await ws.close(code=4404)
        return
    if role == "presenter":
        if not key or not secrets.compare_digest(key, rm.key):
            await ws.accept()
            await send(ws, {"t": "error", "code": "badkey"})
            await ws.close(code=4401)
            return
        await presenter_loop(ws, rm)
    else:
        await participant_loop(ws, rm, pid)


async def presenter_loop(ws: WebSocket, room: Room):
    await ws.accept()
    room.presenters.append(ws)
    people = sorted(room.people.values(), key=lambda p: p.joined)
    await send(ws, {"t": "welcome", "room": room.code, "saved": room.saved, "stage": room.stage,
                    "people": [p.pawn() for p in people]})
    await send(ws, room.roster())
    room.dirty = True
    try:
        while True:
            raw = await ws.receive_text()
            if len(raw) > 256 * 1024:
                continue
            try:
                msg = json.loads(raw)
            except ValueError:
                continue
            t = msg.get("t")
            if t == "stage":
                st = msg.get("stage") or {}
                if not isinstance(st, dict) or not st.get("id"):
                    continue
                room.stage = {"id": str(st["id"])[:24], "type": str(st.get("type", ""))[:12],
                              "phase": str(st.get("phase", ""))[:12], "pub": st.get("pub") or {}}
                room.types[room.stage["id"]] = room.stage["type"]
                room.phase_t0.setdefault(room.stage["id"] + ":" + room.stage["phase"], time.time())
                room.dirty = True
                await to_people(room, {"t": "stage", "stage": room.stage, "timer": room.timer_info()})
                if room.stage["type"] in ("results", "end"):
                    await send_finals(room)
            elif t == "timer":
                sid, phase = str(msg.get("id", ""))[:24], str(msg.get("phase", ""))[:12]
                left, total = msg.get("left"), msg.get("total")
                if isinstance(left, (int, float)) and isinstance(total, (int, float)) and total > 0:
                    room.timer = {"id": sid, "phase": phase, "ends": time.time() + max(0.0, float(left)), "total": float(total)}
                else:
                    room.timer = None
                info = room.timer_info() or {"id": sid, "phase": phase, "left": None, "total": None}
                await to_people(room, dict(info, t="timer"))
            elif t == "reveal":
                sid, typ, key = str(msg.get("id", ""))[:24], msg.get("type"), msg.get("key") or {}
                before = {p.pid: set(p.badge_list()) for p in room.people.values()}
                stats: Dict[str, Any] = {}
                rkey = sid
                if typ == "cards":
                    stats = score_cards(room, sid, key)
                elif typ == "case":
                    stats = score_case(room, sid, key)
                elif typ == "mask":
                    stats = score_mask(room, sid, key)
                elif typ == "alloc":
                    stats = score_alloc(room, sid, key)
                elif typ == "wheel":
                    stats = score_wheel(room, sid, key)
                    rkey = f"{sid}:r{stats['round']}"
                elif typ == "quiz":
                    stats = score_quiz(room, sid, key)
                    rkey = f"{sid}:q{stats['item']}"
                else:
                    continue
                room.reveal_keys[rkey] = {"type": typ, "stats": stats}
                await to_presenters(room, {"t": "revealStats", "id": rkey, "data": stats})
                await after_scoring(room, rkey, before)
            elif t == "need":
                for sid in (msg.get("ids") or [])[:12]:
                    room.needed.add(str(sid)[:24])
            elif t == "save":
                blob = msg.get("blob")
                if len(json.dumps(blob)) < 200 * 1024:
                    room.saved = blob
            elif t == "summary":
                board = msg.get("board")
                await send(ws, {"t": "summary", "data": results_summary(room, str(board)[:24] if board else None)})
            elif t == "reset":
                for p in room.people.values():
                    p.answers.clear(); p.points.clear(); p.badges.clear(); p.history.clear(); p.results.clear()
                    p.rank = p.prev_rank = None
                    await send(p.ws, p.me(len(room.people)))
                room.reveal_keys.clear()
                room.reveal_order.clear(); room.board_ranks.clear(); room.board_seq.clear()
                room.wheel_top.clear(); room.quiz_ans.clear(); room.phase_t0.clear()
                room.timer = None
                room.dirty = True
            elif t == "ping":
                await send(ws, {"t": "pong"})
    except WebSocketDisconnect:
        pass
    except Exception:
        pass
    finally:
        if ws in room.presenters:
            room.presenters.remove(ws)


def make_pseudonym(room: Room):
    used = {(p.adj, p.noun, p.num) for p in room.people.values()}
    rnd = random.SystemRandom()
    for _ in range(500):
        c = (rnd.randrange(N_ADJ), rnd.randrange(N_NOUN), rnd.randint(10, 99))
        if c not in used:
            return c
    return (rnd.randrange(N_ADJ), rnd.randrange(N_NOUN), rnd.randint(100, 999))


def clean_answer(kind: str, data: Any) -> Optional[Dict[str, Any]]:
    if not isinstance(data, dict):
        return None
    if kind == "o":
        o = data.get("o")
        return {"o": o} if isinstance(o, int) and 0 <= o < 12 else None
    if kind == "v":
        v = data.get("v")
        return {"v": float(v)} if isinstance(v, (int, float)) and 0 <= v <= 100 else None
    if kind == "a":
        a = data.get("a")
        if not isinstance(a, dict) or len(a) > 20:
            return None
        return {"a": {str(k)[:12]: int(v) for k, v in a.items() if isinstance(v, (int, float))}}
    if kind == "m":
        m = data.get("m")
        return {"m": sorted({int(x) for x in m if isinstance(x, int)})[:60]} if isinstance(m, list) else None
    if kind == "vote":
        comp = [str(c)[:16] for c in (data.get("comp") or []) if isinstance(c, str)][:8]
        tone = data.get("tone") if data.get("tone") in TONES else "formal"
        temp = data.get("temp")
        temp = min(1.0, max(0.0, float(temp))) if isinstance(temp, (int, float)) else 0.3
        return {"comp": comp, "tone": tone, "temp": temp}
    if kind == "hunt":
        flags = sorted({int(x) for x in (data.get("flags") or []) if isinstance(x, int) and 0 <= x < 40})
        d = data.get("d") if data.get("d") in DECISIONS else None
        return {"flags": flags, "d": d}
    return None


ANSWER_KIND = {"poll": "o", "crisis": "o", "slider": "v", "cards": "a", "alloc": "a", "mask": "m"}


async def participant_loop(ws: WebSocket, room: Room, pid: str):
    await ws.accept()
    me = room.people.get(pid) if pid else None
    if me is not None:
        if me.ws is not None and me.ws is not ws:
            try:
                await me.ws.close(code=4000)
            except Exception:
                pass
        me.ws = ws
        await send(ws, me.me(len(room.people)))
        await send(ws, {"t": "stage", "stage": room.stage, "timer": room.timer_info()})
        if room.stage.get("type") in ("results", "end"):
            await send(ws, final_for(room, me))
        room.roster_dirty = True
    else:
        await send(ws, {"t": "hello", "stage": room.stage})
    try:
        while True:
            raw = await ws.receive_text()
            if len(raw) > MAX_MESSAGE:
                continue
            try:
                msg = json.loads(raw)
            except ValueError:
                continue
            t = msg.get("t")
            if t == "join" and me is None:
                if len(room.people) >= MAX_PARTICIPANTS:
                    await send(ws, {"t": "error", "code": "full"})
                    continue
                group = "a" if msg.get("group") == "a" else "i"
                adj, noun, num = make_pseudonym(room)
                me = Participant(secrets.token_urlsafe(12), group, adj, noun, num, room.assign_team(group))
                me.ws = ws
                room.people[me.pid] = me
                room.roster_dirty = True
                await to_presenters(room, dict(me.pawn(), t="joined"))
                await send(ws, me.me(len(room.people)))
                await send(ws, {"t": "stage", "stage": room.stage, "timer": room.timer_info()})
            elif t == "answer" and me is not None:
                if not me.allow():
                    continue
                sid = str(msg.get("id", ""))[:24]
                typ = room.stage.get("type")
                if typ == "case":
                    kind = "vote" if room.stage.get("phase") == "vote" else "hunt"
                    if not accepting(room, sid, kind):
                        await send(ws, {"t": "nack", "id": sid})
                        continue
                    data = clean_answer(kind, msg.get("data"))
                    if data is None:
                        continue
                    me.answers[sid + ":" + kind] = data
                elif typ in ("wheel", "quiz"):
                    if not accepting(room, sid, "x"):
                        await send(ws, {"t": "nack", "id": sid})
                        continue
                    data = clean_answer("o", msg.get("data"))
                    if data is None or data["o"] >= (4 if typ == "wheel" else 2):
                        continue
                    ph = room.stage.get("phase") or ""
                    akey = sid + ":" + ph
                    if akey in me.answers:
                        await send(ws, {"t": "ack", "id": sid})
                        continue
                    if typ == "quiz":
                        tm = room.timer
                        if tm and tm["id"] == sid and tm["phase"] == ph:
                            start = tm["ends"] - tm["total"]
                        else:
                            start = room.phase_t0.get(akey, time.time())
                        data["el"] = round(max(0.0, time.time() - start), 2)
                    me.answers[akey] = data
                else:
                    if not accepting(room, sid, "x"):
                        await send(ws, {"t": "nack", "id": sid})
                        continue
                    data = clean_answer(ANSWER_KIND.get(typ, ""), msg.get("data"))
                    if data is None:
                        continue
                    me.answers[sid] = data
                room.dirty = True
                await send(ws, {"t": "ack", "id": sid})
            elif t == "ping":
                await send(ws, {"t": "pong"})
    except WebSocketDisconnect:
        pass
    except Exception:
        pass
    finally:
        if me is not None and me.ws is ws:
            me.ws = None
            room.roster_dirty = True


# Static web application (must be mounted last).
if os.path.isdir(STATIC_DIR):
    app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="web")
