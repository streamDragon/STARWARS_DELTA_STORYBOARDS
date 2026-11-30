# COPY AI — GitHub connection from Unity (Windows)

Source-inspected on 2026-11-30. GitHub CLI (`gh`) is optional, but the current atomic publisher runs `git.exe`. This is a separate dependency from GitHub CLI. The current UI can store a protected local GitHub token without CLI. Actual publication from Devora's workstation has not been verified.

1. Use a GitHub account with write access to `streamDragon/STARWARS_DELTA_STORYBOARDS` (accept the repository invitation if needed).
2. In Unity: STAR WARS DELTA → Publishing → GitHub Connection Settings.
3. Open the authorization page and create your own token. Prefer a fine-grained token limited to this repository with Contents read/write, if available; the current Unity button opens the classic public_repo token page. Never send the token to ChatGPT or put it in project files.
4. Paste only into the masked GitHub token field, then SAVE AND CONNECT (NO CLI), then CHECK CONNECTION. The token is stored locally in the protected Windows credential store; it is not part of Plastic or GitHub.
5. The current atomic publishing implementation still needs Git for Windows (`git.exe` on PATH). It does not need GitHub CLI. Until an API-only path is implemented and tested, install Git for Windows using its normal GUI installer if it is absent, and restart Unity Hub/Unity to refresh PATH. No terminal commands are needed for the designer.
6. Open the correct scene, Refresh, COPY AI. Require actual publish success and a new capture link; a successful connection check alone does not prove publication. Paste the copied instructions into ChatGPT. Verify a new CURRENT snapshot and the matching map on the website.

## Developer handoff
`MY_WaveAiTempGitHubPublisher.PublishCanonicalCurrent` calls `MY_DesignerAiGitHubClient.PutFilesAtomically`, which currently invokes `PutFilesAtomicallyWithLocalGit` only. `PutFilesAtomicallyWithApi` exists but is not called. For a truly no-install designer experience, implement and regression-test a wave-specific API-only path/fallback before any Git push, preserving atomic CURRENT+STACK publication, expected parent checks, path validation, batching, no-force ref update, and remote content verification. Do not automatically install tools, expose credentials, or retry an ambiguous failed push. Test with `git` and `gh` absent, including missing permissions, network failure, and concurrent main updates. No new Unity implementation is claimed here.
