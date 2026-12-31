BENGAL SEMI AI    /    OPEN ASIC FLOW
Use a fresh directory per design. Start a LibreLane 3.1.1 environment with
Icarus Verilog, Python 3 and the Classic tools. Read the installation guide
at https://librelane.readthedocs.io/ . SKY130A is provisioned through Ciel.
Allow space for the PDK and three runs. Network access may be needed on the
first run. Inspect config.json, especially the target period and die area.
Run python3 implement.py from this directory. The script runs RTL tests,
then any boundary scan tests, and launches Classic. It retries placement
density at a fixed clock period, with timing repair, CTS, detailed routing,
extraction, STA, DRC and LVS requested. Inspect all logs, constraints and
corner coverage. Find each run in runs/<tag>/final and load review-*.json
back into the same web project with the same clock. Missing reports,
tool errors or unclean metrics keep the checked run unresolved.
Changing the design or config changes the review identifier.

For combinational designs the LibreLane top is scan_core, with registered
parallel I/O and boundary scan. Hold shift and capture low for normal
operation. Read registered results one edge after applying data. Stuck-at
coverage applies to input and primitive gate stems of the original logic.
It excludes the wrapper, physical defects, timing faults and bridging.
The optional browser-generated bengal_core.gds uses a DIFFERENT top,
the unregistered core plus output buffers. Its experimental single row uses
LI1 pin access with M1/M2/M3 channels. The geometric precheck covers
signal wire widths, spacing, via contact, and net partitions only. It
assumes intact library cells. It does not check all process rules, body
ties, antenna effects, the power grid or transistor-level equivalence.

These are research cores. No manufacturing clearance is issued. A real chip
requires approved PDK and IP, complete design constraints, power and clock
intent, pad frame, ESD, DFT and test access, package, extraction and corner
signoff, power integrity, reliability, density and fill, foundry-qualified
DRC, LVS, ERC, antenna and final independent release review.
