#!/usr/bin/env python3
"""Bengal Semi | Simulate, then retry physical implementation at fixed clock."""
import datetime, hashlib, json, math, os, shutil, subprocess
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
config = json.loads(Path('config.json').read_text())
required = json.loads(Path('checks.json').read_text())
for tool in ['iverilog', 'vvp', 'librelane']:
    if not shutil.which(tool):
        raise SystemExit('Install the LibreLane 3.1.1 tool environment and Icarus Verilog. Missing '+tool)
def bench(name, files):
    subprocess.run(['iverilog','-g2012','-s',name,'-o',name+'.sim',*files],check=True)
    subprocess.run(['vvp',name+'.sim'],check=True)
bench('tb', ['design.v','tb.sv'])
if Path('scan.v').exists():
    bench('scan_tb', ['design.v','scan.v','scan_tb.sv'])
digest = hashlib.sha256(Path('design.v').read_bytes()+(Path('scan.v').read_bytes() if Path('scan.v').exists() else b'')+Path('config.json').read_bytes()).hexdigest()
stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%d_%H%M%S_%f')
def clean(metrics, key):
    vals = [v for k,v in metrics.items() if k==key or k.startswith(key+'__corner:')]
    return bool(vals) and all(type(v) in (float,int) and math.isfinite(v) and v==0 for v in vals)
for n,density in enumerate([55,46,38]):
    tag = 'bengal_'+stamp+'_'+str(n)
    cfg = dict(config, PL_TARGET_DENSITY_PCT=density)
    Path('candidate.json').write_text(json.dumps(cfg,indent=2))
    print('Attempt',n+1,'density',density,'clock period',cfg['CLOCK_PERIOD'],'ns',flush=True)
    status = subprocess.run(['librelane','--flow','Classic','--pdk','sky130A',
                            '--run-tag',tag,'candidate.json']).returncode
    directory = Path('runs')/tag/'final'
    metric_file = directory/'metrics.json'
    if not metric_file.exists():
        print('Missing final metrics. Check runs/'+tag)
        if not directory.parent.exists():raise SystemExit(status or 1)
        continue
    metrics = json.loads(metric_file.read_text())
    artifacts = {}
    for ext in ['gds','def','spef']:
        artifacts[ext]=[str(p) for p in directory.rglob('*.'+ext) if p.stat().st_size>0]
    review = dict(digest=digest,design=cfg['DESIGN_NAME'],period=cfg['CLOCK_PERIOD'],
                  density=density,exit_code=status,artifacts=artifacts,metrics=metrics,tag=tag)
    Path('review-'+tag+'.json').write_text(json.dumps(review,indent=2))
    pending=[label for label,key in required.items() if not clean(metrics,key)]
    if not pending and status==0 and all(artifacts.values()):
        print('Requested engineering checks clean. Independent foundry review still required.',directory)
        break
    print('Review required',pending,artifacts,'exit',status)
else:
    raise SystemExit('No clean implementation confirmed. Inspect tool logs. Never waive missing checks.')
