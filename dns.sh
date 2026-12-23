#!/bin/bash
# status.kanon.systems → GitHub Pages. "on" only after the custom domain is set in the
# repository's Pages settings: a record that points at Pages with no page behind it can
# be claimed by any GitHub account.   ./dns.sh on | off
set -euo pipefail
( set -a; . ~/.kanon/cloudflare.env; set +a; MODE="${1:?on or off}" python3 - <<'P'
import os,json,urllib.request
tok=next(v for k,v in os.environ.items() if k in("CLOUDFLARE_API_TOKEN","CF_API_TOKEN","CLOUDFLARE_TOKEN","CLOUDFLARE_DNS_TOKEN"))
def c(m,p,b=None):
    r=urllib.request.Request("https://api.cloudflare.com/client/v4"+p,method=m,data=json.dumps(b).encode() if b else None,headers={"Authorization":"Bearer "+tok,"Content-Type":"application/json"})
    return json.load(urllib.request.urlopen(r))["result"]
z=c("GET","/zones?name=kanon.systems")[0]["id"]; q=f"/zones/{z}/dns_records"
have=[r for r in c("GET",q+"?name=status.kanon.systems") if r["content"]=="vamsytech.github.io"]
if os.environ["MODE"]=="off":
    for r in have: c("DELETE",f"{q}/{r['id']}"); print("removed",r["name"])
elif not have: print("made",c("POST",q,{"type":"CNAME","name":"status","content":"vamsytech.github.io","proxied":False,"ttl":300,"comment":"Status page on GitHub Pages"})["name"])
P
)
