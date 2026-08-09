"""
Unified Entrypoint Runner to Start All Dealership FastMCP Servers
Runs BMW, Tesla, Ford, Toyota, Chevrolet, Tata, and Payment Gateway MCP servers concurrently.
"""

import sys
import subprocess
import os
import signal
import time
from pathlib import Path

BRANDS = ["BMW", "Tesla", "Ford", "Toyota", "Chevrolet", "Tata"]

def main():
    dealership_dir = Path(__file__).resolve().parent
    python_bin = sys.executable

    processes = []

    print("\n🚀 [FastMCP Cluster] Launching all 7 Dealership MCP Servers...")
    print("=" * 70)

    try:
        # 1. Launch Brand MCP Servers
        for brand in BRANDS:
            cmd = [python_bin, str(dealership_dir / "mcp_brand_server.py"), "--brand", brand]
            p = subprocess.Popen(cmd)
            processes.append((f"{brand} Brand MCP Server", p))
            print(f"  ✓ Started {brand} FastMCP Server (PID: {p.pid})")

        # 2. Launch Payment Gateway MCP Server
        cmd_payment = [python_bin, str(dealership_dir / "mcp_payment_server.py")]
        p_pay = subprocess.Popen(cmd_payment)
        processes.append(("Payment Gateway MCP Server", p_pay))
        print(f"  ✓ Started Payment Gateway FastMCP Server (PID: {p_pay.pid})")

        print("=" * 70)
        print("✅ All 7 FastMCP Servers are active and listening!")
        print("Press Ctrl+C at any time to gracefully terminate all server processes.\n")

        # Keep main process alive and monitor status
        while True:
            time.sleep(1.5)
            for name, proc in processes:
                exit_code = proc.poll()
                if exit_code is not None:
                    print(f"⚠️ [{name}] Process PID {proc.pid} exited with code {exit_code}")

    except KeyboardInterrupt:
        print("\n🛑 Shutting down all FastMCP Server processes...")
        for name, proc in processes:
            if proc.poll() is None:
                proc.terminate()
                print(f"  ✓ Stopped {name} (PID: {proc.pid})")
        print("Done.")
        sys.exit(0)

if __name__ == "__main__":
    main()
