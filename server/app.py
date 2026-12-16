"""
Son Karar / Final Say: live session server.

A small FastAPI application that connects the projector screen and the
participants' phones over WebSockets. It keeps everything in
memory, asks for no e-mail address or password and forgets a room a few hours
after it was created. A display name is optional and may be a nickname. The static web application in ../docs is served from the same process,
so the server can also run on its own without GitHub Pages.

Prof. Dr. Utku Kose, 2026.
"""

import asyncio
import json
import math
import os
import random
import secrets
import statistics
import time
import unicodedata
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
NAME_MAX = 20
AVATAR_MAX = 999999
FLUSH_EVERY = 0.25
GRACE = 3.0
STREAK_BADGE = 5
N_ADJ, N_NOUN = 16, 16
MAP_MIN = 6
GOV_BADGE = 60
CELL_MIN = 5


# --------------------------------------------------------------------------- #
# Model                                                                       #
# --------------------------------------------------------------------------- #

class Participant:
    def __init__(self, pid: str, group: str, adj: int, noun: int, num: int, team: str = "m",
                 lvl: str = "y", name: str = "", av: Optional[int] = None):
        self.pid = pid
        self.group = group
        self.lvl = lvl
        self.team = team
        self.adj, self.noun, self.num = adj, noun, num
        self.name = name
        self.av = av
        self.code = ""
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
            "t": "you", "pid": self.pid, "group": self.group, "lvl": self.lvl, "team": self.team, "adj": self.adj,
            "noun": self.noun, "num": self.num, "name": self.name, "av": self.av, "score": self.score, "badges": self.badge_list(),
            "answers": self.answers, "results": self.results, "rank": self.rank, "n": n,
        }

    def pawn(self) -> Dict[str, Any]:
        return {"adj": self.adj, "noun": self.noun, "num": self.num, "name": self.name, "av": self.av,
                "group": self.group, "team": self.team}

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
        self.sug_keys: Dict[str, Dict[str, int]] = {}
        self.refs: Dict[str, str] = {}
        self.closed = False

    def anon_code(self) -> str:
        """A random code that links a participant's answers in the data export without identifying them."""
        used = {p.code for p in self.people.values()}
        while True:
            code = secrets.token_hex(3)
            if code not in used:
                return code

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

    def assign_team(self, group: str, lvl: str = "y") -> str:
        """Teams are balanced by group: academic and administrative participants are split as evenly as
        possible between the two teams, and within each group managers and staff are spread as well."""
        def key(t):
            same = sum(1 for p in self.people.values() if p.team == t and p.group == group)
            role = sum(1 for p in self.people.values() if p.team == t and p.group == group and p.lvl == lvl)
            total = sum(1 for p in self.people.values() if p.team == t)
            return (same, role, total, random.random())
        return min(("m", "s"), key=key)

    def unique_name(self, name: str) -> str:
        """A chosen name is kept as typed; a name already in the room gets a number."""
        if not name:
            return ""
        taken = {p.name.casefold() for p in self.people.values() if p.name}
        if name.casefold() not in taken:
            return name
        for k in range(2, 100):
            cand = f"{name[:NAME_MAX - 3].rstrip()} {k}"
            if cand.casefold() not in taken:
                return cand
        return ""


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


def agg_map(room: Room, sid: str) -> Dict[str, Any]:
    tasks: Dict[str, Dict[str, Any]] = {}
    n = 0
    for _, a in answers_for(room, sid):
        pl = a.get("p") or {}
        if not pl:
            continue
        n += 1
        for tid, xy in pl.items():
            t = tasks.setdefault(tid, {"pts": []})
            if len(t["pts"]) < 600:
                t["pts"].append(xy)
    for t in tasks.values():
        xs = [p[0] for p in t["pts"]]
        ys = [p[1] for p in t["pts"]]
        t["n"] = len(xs)
        t["mx"] = round(statistics.mean(xs), 1) if xs else None
        t["my"] = round(statistics.mean(ys), 1) if ys else None
        t["sd"] = round((statistics.pstdev(xs) ** 2 + statistics.pstdev(ys) ** 2) ** 0.5, 1) if len(xs) > 1 else 0.0
    return {"n": n, "tasks": tasks}


def pair_map(room: Room, ref: str, sid: str) -> Dict[str, Any]:
    """Start and end means of each task over the participants who placed it on both maps, so that the
    comparison is made within the same people when some participants leave before the end."""
    tasks: Dict[str, Dict[str, float]] = {}
    n = 0
    for p in room.people.values():
        a = (p.answers.get(ref) or {}).get("p") or {}
        b = (p.answers.get(sid) or {}).get("p") or {}
        common = [tid for tid in b if tid in a]
        if not common:
            continue
        n += 1
        for tid in common:
            t = tasks.setdefault(tid, {"n": 0, "x0": 0.0, "y0": 0.0, "x1": 0.0, "y1": 0.0})
            t["n"] += 1
            t["x0"] += a[tid][0]
            t["y0"] += a[tid][1]
            t["x1"] += b[tid][0]
            t["y1"] += b[tid][1]
    return {"n": n, "tasks": {tid: dict({"n": t["n"]}, **{k: round(t[k] / t["n"], 1) for k in ("x0", "y0", "x1", "y1")})
                              for tid, t in tasks.items()}}


def agg_sug(room: Room, sid: str, i: int, nopts: int = 3) -> Dict[str, Any]:
    out = agg_poll(room, f"{sid}:q{i}", nopts)
    seen = {"saw": [0] * nopts, "not": [0] * nopts}
    for _, a in answers_for(room, f"{sid}:q{i}"):
        o = a.get("o")
        if isinstance(o, int) and 0 <= o < nopts:
            seen["saw" if a.get("s") else "not"][o] += 1
    out.update(seen)
    out["i"] = i
    return out


def agg_gov(room: Room, sid: str) -> Dict[str, Any]:
    counts: Dict[str, int] = {}
    teams = {"m": {"n": 0, "counts": {}}, "s": {"n": 0, "counts": {}}}
    n = 0
    for p, a in answers_for(room, sid):
        picks = a.get("g") or []
        if not picks:
            continue
        n += 1
        tm = teams.get(p.team)
        if tm is not None:
            tm["n"] += 1
        for m in picks:
            counts[m] = counts.get(m, 0) + 1
            if tm is not None:
                tm["counts"][m] = tm["counts"].get(m, 0) + 1
    return {"n": n, "counts": counts, "teams": teams}


def phase_index(phase: Optional[str]) -> int:
    digits = "".join(ch for ch in (phase or "") if ch.isdigit())
    return int(digits) if digits else 0


def aggregate(room: Room, sid: str, typ: str, pub: Optional[Dict[str, Any]] = None, phase: Optional[str] = None) -> Dict[str, Any]:
    pub = pub or {}
    if typ == "map":
        out = agg_map(room, sid)
        if pub.get("ref"):
            ref = str(pub["ref"])[:24]
            out["ref"] = agg_map(room, ref)
            out["pair"] = pair_map(room, ref, sid)
        return out
    if typ == "sug":
        return agg_sug(room, sid, phase_index(phase), int(pub.get("n") or 3))
    if typ == "alloc":
        return agg_alloc(room, sid)
    if typ == "gov":
        return agg_gov(room, sid)
    if typ == "results":
        return results_summary(room)
    return {}


# --------------------------------------------------------------------------- #
# Scoring (idempotent: points are stored per stage and re-computed)           #
# --------------------------------------------------------------------------- #

def award(p: Participant, sid: str, pts: int, badges: set):
    p.points[sid] = int(pts)
    p.badges[sid] = set(badges)


def rhu(x: float) -> int:
    """Round half up, the same way as Math.round in the browser."""
    return int(math.floor(x + 0.5))


def score_map(room: Room, sid: str, key: Dict[str, Any]) -> Dict[str, Any]:
    ref = str(key.get("ref") or "")[:24]
    done = 0
    for p, a in answers_for(room, sid):
        k = len(a.get("p") or {})
        ok = k >= MAP_MIN
        both = ok and ref and len((p.answers.get(ref) or {}).get("p") or {}) >= MAP_MIN
        done += 1 if ok else 0
        award(p, sid, 5 if ok else 0, {"harita"} if both else set())
        p.results[sid] = {"placed": k, "pts": 5 if ok else 0}
    out = agg_map(room, sid)
    out["done"] = done
    if ref:
        out["pair"] = pair_map(room, ref, sid)
    return out


def score_sug(room: Room, sid: str, key: Dict[str, Any]) -> Dict[str, Any]:
    i = int(key.get("item") or 0)
    ans = int(key.get("ans") or 0)
    sug = int(key.get("sug") or 0)
    nitems = int(key.get("n") or 6)
    limit = float(key.get("limit") or 20)
    akey = f"{sid}:q{i}"
    room.sug_keys[akey] = {"ans": ans, "sug": sug}
    wrong = sug != ans
    right = {"a": [0, 0], "i": [0, 0]}
    for p, a in answers_for(room, akey):
        o = a.get("o")
        s = bool(a.get("s"))
        el = float(a.get("el", limit))
        ok = o == ans
        pts = 10 + rhu(5 * max(0.0, 1.0 - el / limit)) if ok else 0
        h = p.history.setdefault("sug", {})
        h[str(i)] = {"o": o, "s": s, "ok": ok, "sug": sug, "wrong": wrong}
        badges = set()
        if i == nitems - 1:
            items = list(h.values())
            sw = sum(1 for x in items if x["s"] and x["wrong"])
            fw = sum(1 for x in items if x["s"] and x["wrong"] and x["o"] == x["sug"])
            if sw >= 1 and fw == 0:
                badges.add("dikkat")
            if len(items) >= nitems and all(x["ok"] for x in items):
                badges.add("tam")
        award(p, akey, pts, badges)
        p.results[akey] = {"o": o, "ans": ans, "sug": sug, "s": s, "ok": ok, "el": round(el, 1), "pts": pts}
        right[p.group][0] += 1 if ok else 0
        right[p.group][1] += 1
    agg = agg_sug(room, sid, i)
    rate = lambda x: round(100 * x[0] / x[1]) if x[1] else None
    def split(counts):
        n = sum(counts)
        return {"n": n, "ok": counts[ans] if ans < len(counts) else 0, "pick": counts[sug] if sug < len(counts) else 0}
    agg.update({"item": i, "ans": ans, "sug": sug, "wrong": wrong,
                "sawStats": split(agg["saw"]), "notStats": split(agg["not"]),
                "right": {"all": rate([right["a"][0] + right["i"][0], right["a"][1] + right["i"][1]]),
                          "a": rate(right["a"]), "i": rate(right["i"])}})
    return agg


def score_alloc(room: Room, sid: str, key: Dict[str, Any]) -> Dict[str, Any]:
    tool_low = 0
    n = 0
    for p, a in answers_for(room, sid):
        amap = a.get("a") or {}
        tool = amap.get("tool", 0)
        if not isinstance(tool, (int, float)) or sum(v for v in amap.values() if isinstance(v, (int, float))) != 100:
            continue
        n += 1
        ok = tool <= 5
        tool_low += 1 if ok else 0
        award(p, sid, 5 + (5 if ok else 0), {"sahip"} if ok else set())
        p.history["blame"] = {"tool": tool}
        p.results[sid] = {"tool": tool, "pts": 5 + (5 if ok else 0)}
    out = agg_alloc(room, sid)
    out["toolLow"] = round(100 * tool_low / n) if n else None
    return out


def clean_rules(raw: Any) -> Optional[Dict[str, Any]]:
    """The presenter sends the simulation rules; only the parts the evaluator needs are kept."""
    if not isinstance(raw, dict):
        return None
    try:
        start = {k: float(raw["start"][k]) for k in ("z", "o", "g", "u")}
        scale = {"z": float(raw["scale"]["z"]), "o": float(raw["scale"]["o"])}
        events = []
        for ev in list(raw["events"])[:12]:
            cases = []
            for c in list(ev["cases"])[:8]:
                cases.append({"all": [str(x)[:12] for x in list(c.get("all") or [])[:6]],
                              "d": {k: float(v) for k, v in (c.get("d") or {}).items() if k in ("z", "o", "g", "u")}})
            events.append({"cases": cases})
        measures = [str(m)[:12] for m in list(raw["measures"])[:12]]
        return {"start": start, "scale": scale, "events": events, "measures": measures, "pick": int(raw.get("pick") or 3)}
    except (KeyError, TypeError, ValueError):
        return None


def gov_run(picks: List[str], rules: Dict[str, Any]) -> Dict[str, Any]:
    s = dict(rules["start"])
    tl = []
    for ev in rules["events"]:
        for ci, c in enumerate(ev["cases"]):
            if all(x in picks for x in c["all"]):
                for k, v in c["d"].items():
                    s[k] += v
                tl.append(ci)
                break
    clamp = lambda x: max(0, min(100, x))
    parts = [clamp(rhu(100 * s["z"] / rules["scale"]["z"])), clamp(rhu(100 - rules["scale"]["o"] * s["o"])),
             clamp(rhu(s["g"])), clamp(rhu(s["u"]))]
    return {"overall": rhu(sum(parts) / 4), "parts": parts, "tl": tl, "z": s["z"], "o": s["o"]}


def team_picks(counts: Dict[str, int], measures: List[str], k: int, fill: Optional[Dict[str, int]] = None) -> List[str]:
    """A team's measures are its k most chosen ones. If the team chose fewer than k different measures,
    the room's most chosen measures complete the list."""
    order = {m: i for i, m in enumerate(measures)}
    def ranked(c: Dict[str, int], skip: List[str]) -> List[str]:
        return sorted((m for m in measures if c.get(m, 0) > 0 and m not in skip), key=lambda m: (-c.get(m, 0), order[m]))
    out = ranked(counts, [])[:k]
    if out and len(out) < k and fill:
        out += ranked(fill, out)[:k - len(out)]
    return out


def score_gov(room: Room, sid: str, key: Dict[str, Any]) -> Dict[str, Any]:
    rules = clean_rules(key.get("rules"))
    if rules is None:
        return {}
    k = rules["pick"]
    for p, a in answers_for(room, sid):
        picks = [m for m in (a.get("g") or []) if m in rules["measures"]]
        if len(picks) != k:
            continue
        res = gov_run(picks, rules)
        pts = rhu(res["overall"] / 5)
        award(p, sid, pts, {"mimar"} if res["overall"] >= GOV_BADGE else set())
        p.history["gov"] = {"picks": picks, "overall": res["overall"]}
        p.results[sid] = {"picks": picks, "overall": res["overall"], "parts": res["parts"], "pts": pts}
    agg = agg_gov(room, sid)
    teams = {}
    for tk, tm in agg["teams"].items():
        picks = team_picks(tm["counts"], rules["measures"], k, agg["counts"])
        teams[tk] = dict(gov_run(picks, rules), picks=picks, n=tm["n"]) if len(picks) == k else {"picks": picks, "n": tm["n"]}
    agg["teamRuns"] = teams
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


def sug_summary(p: Participant) -> Dict[str, int]:
    items = list((p.history.get("sug") or {}).values())
    return {
        "n": len(items),
        "acc": sum(1 for x in items if x["ok"]),
        "sw": sum(1 for x in items if x["s"] and x["wrong"]),
        "fw": sum(1 for x in items if x["s"] and x["wrong"] and x["o"] == x["sug"]),
        "rr": sum(1 for x in items if x["s"] and not x["wrong"] and x["o"] != x["sug"]),
    }


def profile_of(p: Participant) -> str:
    s = sug_summary(p)
    if not s["n"]:
        return "balanced"
    tool = (p.history.get("blame") or {}).get("tool")
    if s["fw"] >= 2 or (s["fw"] == 1 and isinstance(tool, (int, float)) and tool > 10):
        return "fast"
    if s["fw"] == 0 and s["rr"] >= 1:
        return "cautious"
    if s["fw"] == 0 and s["sw"] >= 1 and s["acc"] >= s["n"] - 1:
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
        sums = [sug_summary(p) for p in gp]
        answered = sum(s["n"] for s in sums)
        return {
            "n": len(gp),
            "avg": round(statistics.mean([p.score for p in gp]), 1) if gp else None,
            "acc": round(100 * sum(s["acc"] for s in sums) / answered) if answered else None,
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
    if typ == "sug":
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


def final_msg(room: Room, p: Participant, rank: int, n: int) -> Dict[str, Any]:
    return {"t": "final", "profile": profile_of(p), "score": p.score, "rank": rank, "n": n,
            "badges": p.badge_list(), "streak": streak_of(room, p), "exp": sug_summary(p),
            "gov": p.history.get("gov"), "blame": p.history.get("blame")}


def final_for(room: Room, me: Participant) -> Dict[str, Any]:
    people = sorted(room.people.values(), key=lambda p: (-p.score, p.joined))
    rank = next((i for i, p in enumerate(people, start=1) if p is me), len(people))
    return final_msg(room, me, rank, len(people))


async def send_finals(room: Room):
    people = sorted(room.people.values(), key=lambda p: (-p.score, p.joined))
    n = len(people)
    for rank, p in enumerate(people, start=1):
        await send(p.ws, final_msg(room, p, rank, n))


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


@app.middleware("http")
async def revalidate_static(request, call_next):
    """Browsers check pages and assets again on every load, so an update reaches every phone at once."""
    response = await call_next(request)
    if not request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-cache"
    return response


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
    return {"exists": bool(room) and not room.closed, "closed": bool(room) and room.closed,
            "n": len(room.people) if room else 0}


def paired_maps(room: Room) -> Dict[str, Any]:
    """Each participant's placements on every map, under a random code and without names, so that the
    change between the opening and the closing map can be measured within the same people. The group and
    the role are included only when every group, and every role within a group, has at least CELL_MIN people."""
    sids = [sid for sid, typ in room.types.items() if typ == "map"]
    people = []
    for p in room.people.values():
        maps = {}
        for sid in sids:
            pl = (p.answers.get(sid) or {}).get("p") or {}
            if pl:
                maps[sid] = {tid: list(xy) for tid, xy in pl.items()}
        if maps:
            people.append((p, maps))
    groups: Dict[str, int] = {}
    cells: Dict[str, int] = {}
    for p, _ in people:
        groups[p.group] = groups.get(p.group, 0) + 1
        cells[p.group + p.lvl] = cells.get(p.group + p.lvl, 0) + 1
    with_group = bool(groups) and min(groups.values()) >= CELL_MIN
    with_role = with_group and min(cells.values()) >= CELL_MIN
    rows = []
    for p, maps in people:
        row: Dict[str, Any] = {"k": p.code}
        if with_group:
            row["g"] = p.group
        if with_role:
            row["lvl"] = p.lvl
        row["maps"] = maps
        rows.append(row)
    rows.sort(key=lambda r: r["k"])
    changes = []
    for to, start in room.refs.items():
        if room.types.get(to) != "map" or room.types.get(start) != "map":
            continue
        both = [r for r in rows if start in r["maps"] and to in r["maps"]]
        tasks: Dict[str, Dict[str, float]] = {}
        for r in both:
            for tid, (x2, y2) in r["maps"][to].items():
                if tid in r["maps"][start]:
                    x1, y1 = r["maps"][start][tid]
                    t = tasks.setdefault(tid, {"n": 0, "sx": 0.0, "sy": 0.0})
                    t["n"] += 1
                    t["sx"] += x2 - x1
                    t["sy"] += y2 - y1
        changes.append({"from": start, "to": to, "n": len(both),
                        "tasks": {tid: {"n": t["n"], "dx": round(t["sx"] / t["n"], 1), "dy": round(t["sy"] / t["n"], 1)}
                                  for tid, t in tasks.items()}})
    return {"stages": sids, "n": len(rows), "group": with_group, "role": with_role, "rows": rows, "changes": changes}


@app.get("/api/rooms/{code}/export")
async def export_room(code: str, key: str = Query(...)):
    room = ROOMS.get(code)
    if not room or not secrets.compare_digest(key, room.key):
        raise HTTPException(404, "Room not found")
    stages = {sid: aggregate(room, sid, typ, {"n": 4}) for sid, typ in room.types.items()}
    reveals = {sid: v.get("stats") for sid, v in room.reveal_keys.items()}
    return JSONResponse({"room": code, "created": room.created, "participants": room.roster(),
                         "stages": stages, "reveals": reveals, "results": results_summary(room),
                         "paired": paired_maps(room)})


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
    if rm.closed:
        await ws.accept()
        await send(ws, {"t": "closed", "room": rm.code})
        await ws.close(code=4410)
        return
    if role == "presenter":
        await presenter_loop(ws, rm)
    else:
        await participant_loop(ws, rm, pid)


async def close_room(room: Room) -> None:
    """Ends the session. Every screen is told, the phones are disconnected and the room takes no new
    participants. The answers stay in memory until the room expires, so the data export remains available."""
    room.closed = True
    room.timer = None
    for p in list(room.people.values()):
        if p.ws is not None:
            await send(p.ws, {"t": "closed", "room": room.code})
            try:
                await p.ws.close(code=4410)
            except Exception:
                pass
    for ws in list(room.presenters):
        await send(ws, {"t": "closed", "room": room.code})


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
                pub = room.stage["pub"]
                if isinstance(pub, dict) and pub.get("ref"):
                    room.refs[room.stage["id"]] = str(pub["ref"])[:24]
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
                if typ == "map":
                    stats = score_map(room, sid, key)
                elif typ == "sug":
                    stats = score_sug(room, sid, key)
                    rkey = f"{sid}:q{stats['item']}"
                elif typ == "alloc":
                    stats = score_alloc(room, sid, key)
                elif typ == "gov":
                    stats = score_gov(room, sid, key)
                    if not stats:
                        continue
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
                room.refs.clear()
                room.sug_keys.clear(); room.phase_t0.clear()
                room.timer = None
                room.dirty = True
            elif t == "close":
                await close_room(room)
            elif t == "ping":
                await send(ws, {"t": "pong"})
    except WebSocketDisconnect:
        pass
    except Exception:
        pass
    finally:
        if ws in room.presenters:
            room.presenters.remove(ws)


def clean_name(raw: Any) -> str:
    """Display names: printable characters only, single spaces, at most NAME_MAX characters."""
    if not isinstance(raw, str):
        return ""
    s = unicodedata.normalize("NFC", raw[:200])
    s = "".join(ch for ch in s if unicodedata.category(ch)[0] != "C")
    return " ".join(s.split())[:NAME_MAX].strip()


def clean_avatar(raw: Any) -> Optional[int]:
    if isinstance(raw, bool) or not isinstance(raw, int) or not 0 <= raw <= AVATAR_MAX:
        return None
    return raw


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
    if kind == "a":
        a = data.get("a")
        if not isinstance(a, dict) or len(a) > 20:
            return None
        return {"a": {str(k)[:12]: int(v) for k, v in a.items() if isinstance(v, (int, float))}}
    if kind == "p":
        p = data.get("p")
        if not isinstance(p, dict) or len(p) > 12:
            return None
        out = {}
        for k, v in p.items():
            if isinstance(v, (list, tuple)) and len(v) == 2 and all(isinstance(x, (int, float)) for x in v):
                out[str(k)[:12]] = [max(0, min(100, int(round(v[0])))), max(0, min(100, int(round(v[1]))))]
        return {"p": out}
    if kind == "g":
        g = data.get("g")
        if not isinstance(g, list):
            return None
        picks = []
        for m in g[:6]:
            m = str(m)[:12]
            if m not in picks:
                picks.append(m)
        return {"g": picks}
    return None


ANSWER_KIND = {"map": "p", "alloc": "a", "gov": "g"}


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
                lvl = "p" if msg.get("lvl") == "p" else "y"
                adj, noun, num = make_pseudonym(room)
                me = Participant(secrets.token_urlsafe(12), group, adj, noun, num, room.assign_team(group, lvl),
                                 lvl=lvl, name=room.unique_name(clean_name(msg.get("name"))),
                                 av=clean_avatar(msg.get("av")))
                me.code = room.anon_code()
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
                if typ == "sug":
                    if not accepting(room, sid, "x"):
                        await send(ws, {"t": "nack", "id": sid})
                        continue
                    raw = msg.get("data") or {}
                    data = clean_answer("o", raw)
                    if data is None or data["o"] >= 3:
                        continue
                    data["s"] = 1 if isinstance(raw, dict) and raw.get("s") else 0
                    ph = room.stage.get("phase") or ""
                    akey = sid + ":" + ph
                    if akey in me.answers:
                        await send(ws, {"t": "ack", "id": sid})
                        continue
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
