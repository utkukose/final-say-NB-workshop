"""
Synthetic participants for rehearsal and load testing.

Each synthetic participant joins a room, waits a few seconds after every new
activity and answers with plausible, randomised behaviour, so the presenter
screen fills with live data exactly as it would in the hall. Use it only for
rehearsal: synthetic answers must never be shown to a real audience as real data.

    python tools/loadtest.py --base https://karar.utkukose.com --room 1234 --n 80

Requires: pip install websockets.
"""

import argparse
import asyncio
import json
import random

import websockets

# Management map: typical positions (contribution, risk) at the start and at the end.
MAP_START = {"tut": (80, 20), "yazi": (74, 34), "rapor": (72, 33), "soru": (70, 40),
             "eleme": (68, 46), "perf": (56, 50), "butce": (56, 40), "plan": (66, 26)}
MAP_END = {"tut": (78, 24), "yazi": (66, 58), "rapor": (65, 44), "soru": (58, 62),
           "eleme": (40, 80), "perf": (36, 78), "butce": (52, 54), "plan": (66, 30)}
# Yazman's suggestion: correct option and the option Yazman suggests for each question.
SUG_ANS = [1, 2, 0, 1, 2, 0]
SUG_OPT = [1, 0, 0, 0, 2, 1]
ACTOR_W = {"tool": 0.06, "vendor": 0.12, "it": 0.10, "staff": 0.22, "manager": 0.32, "inst": 0.18}
GOV_W = {"arac": 0.35, "veri": 0.45, "onay": 0.55, "egitim": 0.5, "pilot": 0.35, "olcum": 0.2, "seffaf": 0.2, "kanal": 0.2}


def pick(weights):
    return random.choices(range(len(weights)), weights=weights)[0]


def exposure():
    """Three of the six questions show Yazman's suggestion: two right and one wrong, or the reverse."""
    right = [i for i in range(6) if SUG_ANS[i] == SUG_OPT[i]]
    wrong = [i for i in range(6) if SUG_ANS[i] != SUG_OPT[i]]
    random.shuffle(right)
    random.shuffle(wrong)
    two = random.random() < 0.5
    return set(right[:2 if two else 1] + wrong[:1 if two else 2])


def clamp(x):
    return max(2, min(98, int(round(x))))


def answer(stage, group, me):
    sid, typ, ph, pub = stage.get("id"), stage.get("type"), stage.get("phase"), stage.get("pub") or {}
    if typ == "map" and ph == "open":
        base = MAP_END if pub.get("ref") else MAP_START
        return {"p": {k: [clamp(random.gauss(x, 12)), clamp(random.gauss(y, 12))] for k, (x, y) in base.items()}}
    if typ == "sug" and (ph or "").startswith("q"):
        i = int("".join(ch for ch in ph if ch.isdigit()) or 0) % 6
        ans, sug = SUG_ANS[i], SUG_OPT[i]
        saw = i in me["seen"]
        others = [o for o in range(3) if o != ans]
        if saw and sug != ans:
            o = sug if random.random() < 0.45 else (ans if random.random() < 0.8 else random.choice(others))
        elif saw:
            o = ans if random.random() < 0.92 else random.choice(others)
        else:
            r = random.random()
            o = ans if r < 0.78 else (sug if sug != ans and r < 0.86 else random.choice(others))
        return {"o": o, "s": 1 if saw else 0}
    if typ == "alloc" and ph == "open":
        raw = {k: max(0.0, w * random.uniform(0.4, 1.6)) for k, w in ACTOR_W.items()}
        s = sum(raw.values())
        a = {k: int(round(100 * v / s / 5) * 5) for k, v in raw.items()}
        diff = 100 - sum(a.values())
        a["manager"] = max(0, a["manager"] + diff)
        return {"a": a}
    if typ == "gov" and ph == "open":
        pool = dict(GOV_W)
        picks = []
        for _ in range(int(pub.get("pick") or 3)):
            k = random.choices(list(pool), weights=list(pool.values()))[0]
            picks.append(k)
            pool.pop(k)
        return {"g": picks}
    return None


NAMES = ["Ayşe", "Mehmet", "Zeynep", "Ahmet", "Elif", "Mustafa", "Fatma", "Emre", "Merve", "Burak",
         "Selin", "Can", "Derya", "Hakan", "Gül", "Kerem", "Esra", "Murat", "Seda", "Okan"]


async def person(base, room, idx, stats):
    group = "a" if random.random() < 0.45 else "i"
    lvl = "y" if random.random() < 0.5 else "p"
    name = (random.choice(NAMES) + " " + random.choice("ABCDEFGHKLMNOPRSTUVYZ") + ".") if random.random() < 0.6 else ""
    av = random.randrange(1000000) if random.random() < 0.75 else None
    url = base.replace("http", "ws", 1) + f"/ws?room={room}&role=participant"
    origin = base
    try:
        async with websockets.connect(url, additional_headers={"Origin": origin}, open_timeout=20) as ws:
            pending = None
            me = {"seen": exposure()}
            async for raw in ws:
                m = json.loads(raw)
                if m.get("t") == "hello":
                    await ws.send(json.dumps({"t": "join", "group": group, "lvl": lvl, "name": name, "av": av}))
                elif m.get("t") == "you":
                    stats["joined"] += 1
                elif m.get("t") == "stage":
                    st = m.get("stage") or {}
                    if pending:
                        pending.cancel()
                    pending = asyncio.create_task(respond(ws, st, group, stats, me))
    except Exception as e:  # noqa: BLE001
        stats["errors"] += 1
        stats["last_error"] = repr(e)


async def respond(ws, st, group, stats, me):
    quick = st.get("type") == "sug"
    await asyncio.sleep(random.uniform(1.2, 11.0) if quick else random.uniform(1.0, 9.0))
    data = answer(st, group, me)
    if data is None:
        return
    await ws.send(json.dumps({"t": "answer", "id": st.get("id"), "data": data}))
    stats["answers"] += 1


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://localhost:8091")
    ap.add_argument("--room", required=True)
    ap.add_argument("--n", type=int, default=60)
    ap.add_argument("--duration", type=float, default=0, help="seconds; 0 runs until interrupted")
    args = ap.parse_args()
    stats = {"joined": 0, "answers": 0, "errors": 0, "last_error": ""}
    tasks = []
    for i in range(args.n):
        tasks.append(asyncio.create_task(person(args.base, args.room, i, stats)))
        await asyncio.sleep(random.uniform(0.02, 0.15))
    t = 0.0
    while args.duration <= 0 or t < args.duration:
        await asyncio.sleep(5)
        t += 5
        print(f"joined={stats['joined']} answers={stats['answers']} errors={stats['errors']} {stats['last_error'][:80]}", flush=True)
    for task in tasks:
        task.cancel()


if __name__ == "__main__":
    asyncio.run(main())
