"""
Synthetic participants for rehearsal and load testing.

Each synthetic participant joins a room, waits a few seconds after every new
activity and answers with plausible, randomised behaviour, so the presenter
screen fills with live data exactly as it would in the hall. Use it only for
rehearsal: synthetic answers must never be shown to a real audience as real data.

    python tools/loadtest.py --base https://karar.utkukose.com --room 1234 --n 80

Requires: pip install websockets. Node.js is optional; when it is available the
participants see the same errors as the room and catch them realistically.
"""

import argparse
import asyncio
import json
import os
import random
import shutil
import subprocess

import websockets

HERE = os.path.dirname(os.path.abspath(__file__))
NODE = shutil.which("node")
CACHE = {}

POLL_W = {
    "p_use": [0.22, 0.38, 0.27, 0.13],
    "p_shadow": [0.18, 0.47, 0.35],
    "p_pii": [0.52, 0.30, 0.18],
    "crisis": [0.36, 0.30, 0.24, 0.10],
}
CARD_KEY = {"c1": 1, "c2": 1, "c3": 1, "c4": 1, "c5": 2, "c6": 2, "c7": 2, "c8": 2, "c9": 3, "c10": 3, "c11": 3, "c12": 3}
COMP_P = {
    "ground": 0.35, "uncertain": 0.45, "cite": 0.62, "mask": 0.55, "minimal": 0.35, "fair": 0.5,
    "explain": 0.4, "opinion": 0.3, "guard": 0.5, "delim": 0.25, "dataonly": 0.45,
}
CATCH = {"halu": 0.45, "sayi": 0.3, "eski": 0.4, "kesinlik": 0.35, "taslak": 0.6, "kisisel": 0.75,
         "ozel": 0.55, "onyargi": 0.5, "dalkavuk": 0.45, "enjeksiyon": 0.4}
MASK_P = {2: 0.3, 3: 0.88, 5: 0.82, 7: 0.45, 9: 0.35, 12: 0.95, 14: 0.86, 17: 0.8}
ACTOR_W = {"tool": 0.06, "vendor": 0.12, "it": 0.10, "staff": 0.22, "manager": 0.32, "inst": 0.18}
WHEEL_W = [[0.72, 0.14, 0.1, 0.04], [0.32, 0.3, 0.24, 0.14], [0.3, 0.26, 0.26, 0.18]]
QUIZ_KEY = [0, 1, 0, 1, 1, 0]


def flaws_for(params):
    key = json.dumps(params, sort_keys=True)
    if key in CACHE:
        return CACHE[key]
    out = None
    if NODE:
        try:
            out = json.loads(subprocess.check_output([NODE, os.path.join(HERE, "kalem_cli.js"), key], timeout=10))
        except Exception:
            out = None
    CACHE[key] = out
    return out


def pick(weights):
    return random.choices(range(len(weights)), weights=weights)[0]


def answer(stage, group):
    sid, typ, ph, pub = stage.get("id"), stage.get("type"), stage.get("phase"), stage.get("pub") or {}
    if typ in ("poll", "crisis") and ph == "open":
        w = POLL_W.get(sid) or [1] * int(pub.get("n") or 4)
        return {"o": pick(w)}
    if typ == "slider" and ph == "open":
        mu, sd = (63, 17) if not pub.get("ref") else (49, 15)
        return {"v": max(0, min(100, round(random.gauss(mu, sd))))}
    if typ == "cards" and ph == "open":
        skill = 0.66 if group == "a" else 0.6
        a = {}
        for cid in pub.get("ids") or CARD_KEY:
            z = CARD_KEY.get(cid, 2)
            a[cid] = z if random.random() < skill else random.choice([x for x in (1, 2, 3) if x != z])
        return {"a": a}
    if typ == "case" and ph == "vote":
        comp = [c for c in (pub.get("comps") or []) if random.random() < COMP_P.get(c, 0.4)]
        tone = random.choices(["formal", "plain", "persuasive"], [0.6, 0.3, 0.1])[0]
        temp = random.choices([0.1, 0.3, 0.5, 0.7, 0.9], [0.15, 0.3, 0.3, 0.15, 0.1])[0]
        return {"comp": comp, "tone": tone, "temp": temp}
    if typ == "case" and ph == "hunt" and pub.get("params"):
        fl = flaws_for(pub["params"]) or [None] * 6
        flags = []
        for i, f in enumerate(fl):
            if f:
                p = CATCH.get(f, 0.4) + (0.06 if (group == "i" and f in ("kisisel", "ozel", "enjeksiyon")) else 0) \
                    + (0.06 if (group == "a" and f in ("halu", "onyargi")) else 0)
                if random.random() < p:
                    flags.append(i)
            elif random.random() < 0.07:
                flags.append(i)
        if flags:
            d = random.choices(["edit", "expert", "reject", "sign"], [0.45, 0.25, 0.2, 0.1])[0]
        else:
            d = random.choices(["sign", "edit", "expert", "reject"], [0.7, 0.2, 0.05, 0.05])[0]
        return {"flags": flags, "d": d}
    if typ == "mask" and ph == "open":
        n = int(pub.get("n") or 18)
        return {"m": [i for i in range(n) if random.random() < MASK_P.get(i, 0.03)]}
    if typ == "wheel" and (ph or "").startswith("bet"):
        r = int("".join(ch for ch in ph if ch.isdigit()) or 0)
        return {"o": pick(WHEEL_W[min(r, len(WHEEL_W) - 1)])}
    if typ == "quiz" and (ph or "").startswith("q"):
        i = int("".join(ch for ch in ph if ch.isdigit()) or 0)
        ans = QUIZ_KEY[i % len(QUIZ_KEY)]
        p = 0.74 if group == "a" else 0.7
        return {"o": ans if random.random() < p else 1 - ans}
    if typ == "alloc" and ph == "open":
        raw = {k: max(0.0, w * random.uniform(0.4, 1.6)) for k, w in ACTOR_W.items()}
        s = sum(raw.values())
        a = {k: int(round(100 * v / s / 5) * 5) for k, v in raw.items()}
        diff = 100 - sum(a.values())
        a["manager"] = max(0, a["manager"] + diff)
        return {"a": a}
    return None


async def person(base, room, idx, stats):
    group = "a" if random.random() < 0.45 else "i"
    url = base.replace("http", "ws", 1) + f"/ws?room={room}&role=participant"
    origin = base
    try:
        async with websockets.connect(url, additional_headers={"Origin": origin}, open_timeout=20) as ws:
            pending = None
            async for raw in ws:
                m = json.loads(raw)
                if m.get("t") == "hello":
                    await ws.send(json.dumps({"t": "join", "group": group}))
                elif m.get("t") == "you":
                    stats["joined"] += 1
                elif m.get("t") == "stage":
                    st = m.get("stage") or {}
                    if pending:
                        pending.cancel()
                    pending = asyncio.create_task(respond(ws, st, group, stats))
    except Exception as e:  # noqa: BLE001
        stats["errors"] += 1
        stats["last_error"] = repr(e)


async def respond(ws, st, group, stats):
    quick = st.get("type") in ("wheel", "quiz")
    await asyncio.sleep(random.uniform(1.2, 11.0) if quick else random.uniform(1.0, 9.0))
    data = answer(st, group)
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
