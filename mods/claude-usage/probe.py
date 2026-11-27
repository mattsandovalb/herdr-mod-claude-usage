#!/usr/bin/env python3
"""Data probe for the claude-usage Herdr mod. Prints one JSON object:

  probe.py usage  -> {"usage": {"five_hour": {...}, "seven_day": {...}}} or {"usage": {"error": ...}}

Reads the Claude Code OAuth token from ~/.claude/.credentials.json and sends it
only to api.anthropic.com. Never prints the token. Writes nothing.
"""
import json
import os
import urllib.error
import urllib.request

CREDS = os.path.join(os.path.expanduser("~"), ".claude", ".credentials.json")


def usage():
    try:
        with open(CREDS) as f:
            tok = json.load(f)["claudeAiOauth"]["accessToken"]
    except (OSError, ValueError, KeyError):
        return {"usage": {"error": "no Claude Code login"}}
    req = urllib.request.Request(
        "https://api.anthropic.com/api/oauth/usage",
        headers={
            "Authorization": "Bearer " + tok,
            "anthropic-beta": "oauth-2025-04-20",
            "User-Agent": "claude-code/2",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            d = json.load(r)
    except urllib.error.HTTPError as e:
        return {"usage": {"error": f"HTTP {e.code}"}}
    except Exception as e:  # network
        return {"usage": {"error": type(e).__name__}}
    out = {}
    for k in ("five_hour", "seven_day", "seven_day_opus", "seven_day_sonnet"):
        v = d.get(k)
        if isinstance(v, dict) and v.get("utilization") is not None:
            out[k] = {"pct": v["utilization"], "resets_at": v.get("resets_at")}
    return {"usage": out}


if __name__ == "__main__":
    print(json.dumps(usage()))
