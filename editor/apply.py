"""Install the desktop Word input fix only on the matching SDK build."""
import gzip
import os
from pathlib import Path

root = Path(os.environ.get("DS_ROOT", "/var/www/onlyoffice/documentserver"))
path = root / "sdkjs/word/sdk-all-min.js"
text = path.read_text(encoding="utf-8")
helper = Path(__file__).with_name("input.js").read_text(encoding="utf-8")
changes = [
    ("var z,Fb=[];", helper + "\nconst paragraphInput = createParagraphInput(window);\nvar z,Fb=[];"),
    ("this.KKb[G]=x,this.Ksc[G]", "this.KKb[G]=paragraphInput.wrap(x),this.Ksc[G]"),
    ("return ya?ya.KY(V):!1", "return ya?paragraphInput.insert(this,ya,V):!1"),
]
if "createParagraphInput" in text:
    raise SystemExit("Word input fix already present")
for before, after in changes:
    if text.count(before) != 1:
        raise SystemExit(f"Unexpected Word SDK build at {before}")
    text = text.replace(before, after)
data = text.encode("utf-8")
path.write_bytes(data)
path.with_suffix(".js.gz").write_bytes(gzip.compress(data, mtime=0))
