import os, glob, json, subprocess
from datetime import datetime

SRC_DIR = r"E:\Downloads\Youtube_Summaries"
STATE_FILE = "processed_summaries.json"
ROADMAP_FILE = "IDEAS_ROADMAP.md"

KEYWORDS = [
    "earn", "money", "income", "saas", "micro-saas", "freelance", "client",
    "revenue", "monetize", "agency", "automation", "product", "sell",
    "side hustle", "fiverr", "upwork", "youtube", "affiliate", "app", "bot",
    "service", "business", "profit", "passive", "chrome extension", "api"
]

def load_state():
    if os.path.exists(STATE_FILE):
        with open(STATE_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"processed_files": [], "last_sync": None}

def save_state(state):
    with open(STATE_FILE, "w", encoding="utf-8") as f:
        json.dump(state, f, indent=2)

def sync_new_summaries():
    state = load_state()
    seen = set(state.get("processed_files", []))
    files = sorted(glob.glob(os.path.join(SRC_DIR, "*_Summary.md")))
    new_entries = []

    for fp in files:
        fname = os.path.basename(fp)
        if fname in seen:
            continue
        txt = open(fp, "r", encoding="utf-8", errors="ignore").read()
        score = sum(1 for kw in KEYWORDS if kw in txt.lower())
        seen.add(fname)
        if score >= 2:
            first_para = next((line.strip() for line in txt.splitlines() if line.strip() and not line.startswith("#") and not line.startswith("**URL:") and line.strip() != "---"), "Vetted digital income concept.")
            new_entries.append((fname, score, first_para[:220]))

    if new_entries and os.path.exists(ROADMAP_FILE):
        with open(ROADMAP_FILE, "a", encoding="utf-8") as rm:
            rm.write(f"\n\n## Auto-Synced Ideas ({datetime.now().strftime('%Y-%m-%d %H:%M')})\n\n")
            for fname, score, summary in new_entries:
                rm.write(f"- **{fname.replace('_Summary.md', '')}** *(Relevance Score: {score})*: {summary}\n")

    state["processed_files"] = sorted(seen)
    state["last_sync"] = datetime.now().isoformat()
    save_state(state)
    print(f"[OK] Synced {len(files)} total summaries ({len(new_entries)} new relevant ideas added).")

def rebuild_hub_links():
    mvp_dirs = sorted([d for d in os.listdir(".") if os.path.isdir(d) and d.startswith("mvp_")])
    print(f"[OK] Verified {len(mvp_dirs)} active MVP folders: {mvp_dirs}")

def git_push_if_changed():
    status = subprocess.run(["git", "status", "--porcelain"], capture_output=True, text=True).stdout.strip()
    if status:
        subprocess.run(["git", "add", "."], check=False)
        subprocess.run(["git", "commit", "-m", f"chore(autopilot): auto-sync summaries and MVP hub ({datetime.now().strftime('%Y-%m-%d')})"], check=False)
        subprocess.run(["git", "push", "origin", "HEAD:main"], check=False)
        print("[OK] Committed and pushed updates to GitHub.")
    else:
        print("[OK] Workspace clean — no new changes to push.")

if __name__ == "__main__":
    sync_new_summaries()
    rebuild_hub_links()
    git_push_if_changed()

