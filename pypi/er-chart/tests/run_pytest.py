"""Runs the test suite under Bazel, where there is no `pytest` command to call."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

if __name__ == "__main__":
    # No cache: the runfiles tree is read-only.
    sys.exit(pytest.main([str(Path(__file__).parent), "-p", "no:cacheprovider", *sys.argv[1:]]))
