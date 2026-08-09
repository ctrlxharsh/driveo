"""
Automated Integration Test Runner
"""

from mcp_servers.tests.test_mcp_servers import run_async_tests
import asyncio

if __name__ == "__main__":
    asyncio.run(run_async_tests())
