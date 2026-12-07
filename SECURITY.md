# Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 1.1.x   | :white_check_mark: |
| < 1.1.0 | :x:                |

## Security Architecture

- **Zero Runtime Dependencies:** `use-web-kit` ships with zero third-party runtime dependencies.
- **No Dynamic Code Evaluation:** Worker pools use Blob URLs from serialized pure functions and never call `eval()` or `new Function()` on untrusted input.
- **No Install Hooks:** The published package contains no `preinstall`, `install`, or `postinstall` lifecycle scripts.

## Reporting a Vulnerability

If you discover a security vulnerability in `use-web-kit`, please report it responsibly:

1. **Do not** open a public GitHub issue for security vulnerabilities.
2. Open a [GitHub Security Advisory](https://github.com/tanushbhootra576/use-web-kit/security/advisories/new) with a clear description, reproduction steps, and potential impact.
3. You will receive an acknowledgement within 48 hours and a remediation timeline once triaged.
