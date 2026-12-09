import os, glob, re

SRC_DIR = r"E:\Downloads\Youtube_Summaries"
OUT_FILE = "verified_youtube_ideas.md"

RELEVANT_KEYWORDS = [
    "earn", "money", "income", "saas", "micro-saas", "freelance", "client",
    "revenue", "monetize", "agency", "automation", "product", "sell",
    "side hustle", "fiverr", "upwork", "youtube", "affiliate", "app", "bot",
    "service", "business", "profit", "passive", "chrome extension", "api"
]

def main():
    files = sorted(glob.glob(os.path.join(SRC_DIR, "*_Summary.md")))
    if not files:
        files = sorted(glob.glob(os.path.join(SRC_DIR, "*.md")))

    matched = []
    for fp in files:
        txt = open(fp, "r", encoding="utf-8", errors="ignore").read()
        low = txt.lower()
        score = sum(1 for kw in RELEVANT_KEYWORDS if kw in low)
        if score >= 2:
            matched.append((score, os.path.basename(fp), txt.strip()))

    matched.sort(key=lambda x: x[0], reverse=True)

    with open(OUT_FILE, "w", encoding="utf-8") as out:
        out.write("# Filtered YouTube Summaries for Online Income & Digital Products\n\n")
        out.write(f"Scanned `{SRC_DIR}` — found **{len(matched)}** relevant summaries out of {len(files)} total files.\n\n---\n\n")
        for score, fname, content in matched:
            out.write(f"## Source: {fname} (Relevance Score: {score})\n\n{content}\n\n---\n\n")

    print(f"[OK] Scanned {len(files)} summaries -> extracted {len(matched)} relevant files into {OUT_FILE}")

if __name__ == "__main__":
    main()
