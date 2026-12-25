#!/usr/bin/env python3
"""Deploy public/ to Cloudflare Pages with the direct-upload API (no wrangler needed).

Usage:  python3 tools/deploy_cf.py [project-name]
Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID in the environment.
"""
import base64
import json
import mimetypes
import os
import pathlib
import sys
import time

import requests
from blake3 import blake3

ACC = os.environ.get("CLOUDFLARE_ACCOUNT_ID", "81f27acb11fe111424f2520599f40d07")
TOKEN = os.environ["CLOUDFLARE_API_TOKEN"]
API = "https://api.cloudflare.com/client/v4"
PROJECT = sys.argv[1] if len(sys.argv) > 1 else "easyread"
BRANCH = "main"
ROOT = pathlib.Path(__file__).resolve().parent.parent / "public"
H = {"Authorization": f"Bearer {TOKEN}"}


def ensure_project():
    r = requests.get(f"{API}/accounts/{ACC}/pages/projects/{PROJECT}", headers=H, timeout=60)
    if r.status_code == 200 and r.json().get("success"):
        print("project exists:", r.json()["result"]["name"], r.json()["result"].get("subdomain"))
        return
    r = requests.post(f"{API}/accounts/{ACC}/pages/projects", headers=H, json={"name": PROJECT, "production_branch": BRANCH}, timeout=60)
    print("create project:", r.status_code, r.text[:300])
    r2 = requests.get(f"{API}/accounts/{ACC}/pages/projects/{PROJECT}", headers=H, timeout=60)
    print("project:", r2.status_code, r2.json().get("result", {}).get("subdomain"))


def collect():
    files = {}
    for p in sorted(ROOT.rglob("*")):
        if not p.is_file():
            continue
        rel = "/" + p.relative_to(ROOT).as_posix()
        data = p.read_bytes()
        ext = p.suffix.lstrip(".")
        key = blake3(data + ext.encode()).hexdigest()[:32]
        files[rel] = (key, data, p)
    return files


def main():
    ensure_project()
    files = collect()
    print(f"files {len(files)} bytes {sum(len(v[1]) for v in files.values())}")

    r = requests.get(f"{API}/accounts/{ACC}/pages/projects/{PROJECT}/upload-token", headers=H, timeout=60)
    jwt = r.json()["result"]["jwt"]
    print("upload token ok")

    unique = {}
    for rel, (key, data, p) in files.items():
        unique.setdefault(key, (data, p))
    print("unique blobs", len(unique))

    batch, size, sent = [], 0, 0

    def flush(batch):
        if not batch:
            return
        resp = requests.post(
            f"{API}/pages/assets/upload",
            headers={"Authorization": f"Bearer {jwt}", "Content-Type": "application/json"},
            data=json.dumps(batch),
            timeout=300,
        )
        ok = resp.json().get("success")
        print("  assets batch", len(batch), resp.status_code, ok)
        if not ok:
            print(resp.text[:600])
            sys.exit(1)

    for key, (data, p) in unique.items():
        ctype = mimetypes.guess_type(p.name)[0] or "application/octet-stream"
        batch.append({"key": key, "value": base64.b64encode(data).decode(), "metadata": {"contentType": ctype}, "base64": True})
        size += len(data)
        sent += 1
        if size > 6_000_000:
            flush(batch)
            batch, size = [], 0
    flush(batch)
    print("assets uploaded", sent)

    manifest = {rel: key for rel, (key, _, _) in files.items()}
    r = requests.post(
        f"{API}/accounts/{ACC}/pages/projects/{PROJECT}/deployments",
        headers=H,
        files=[("manifest", (None, json.dumps(manifest), "application/json"))],
        data={"branch": BRANCH},
        timeout=180,
    )
    j = r.json()
    if not j.get("success"):
        print("create deployment failed", r.status_code, r.text[:800])
        sys.exit(1)
    dep = j["result"]["id"]
    url = j["result"]["url"]
    print("deployment", dep, url, j["result"].get("environment"))
    d = {}
    for _ in range(40):
        d = requests.get(f"{API}/accounts/{ACC}/pages/projects/{PROJECT}/deployments/{dep}", headers=H, timeout=60).json()["result"]
        stage = d.get("latest_stage", {})
        print("  stage", stage.get("name"), stage.get("status"))
        if stage.get("status") in ("success", "failure"):
            break
        time.sleep(4)
    print(json.dumps({"id": dep, "url": d.get("url"), "aliases": d.get("aliases"), "environment": d.get("environment"), "stage": d.get("latest_stage")}, ensure_ascii=False))


if __name__ == "__main__":
    main()
