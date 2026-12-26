#!/bin/bash
set -euo pipefail
mkdir -p bilder
swiftc -target "$(uname -m)-apple-macos14.0" ios/App/TagesversWidget/TagesversAnsicht.swift test/widget/main.swift -o /tmp/widgettest
/tmp/widgettest > /tmp/swift.txt
node -e '
const v=require("./ios/App/TagesversWidget/tagesverse.json");
for(const [j,m,t] of [[2026,12,26],[2027,3,28],[2027,10,31],[2028,2,29]])for(const h of [0,23]){
 const d=new Date(j,m-1,t,h,30);
 console.log(`${j}-${m}-${t} ${h} `+v[Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)%v.length].k)}' > /tmp/js.txt
diff /tmp/swift.txt /tmp/js.txt && echo "Widget und App zeigen denselben Vers: OK"
