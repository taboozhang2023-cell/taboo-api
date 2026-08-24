# Install dsh-plugin-agent-workflow into the dsh profile "web".
# This script must run OUTSIDE the harness file sandbox (normal terminal / elevated agent),
# because it writes into C:\Users\Taboo\.dsh\profiles\web which the sandbox denies.
# It never uses `npm` to install packages - only pnpm (profile is pnpm-managed).
#
# Usage:  powershell -ExecutionPolicy Bypass -File .\install-dsh-plugin-agent-workflow.ps1

$ErrorActionPreference = "Stop"
$profileDir = "C:\Users\Taboo\.dsh\profiles\web"
# v0.1.0 tag == commit 15f7ee6fb73ac325e2c91008df0021767e6cf199.
# Prefer the tag (human-readable); fall back to the full commit SHA because pnpm
# resolves a 40-hex SHA directly to a codeload tarball (no `git ls-remote`),
# which also avoids the git+ssh:// ref lookup pnpm otherwise attempts.
$spec = "github:xuanyuanzhifeng/dsh-plugin-agent-workflow#v0.1.0"
$specSha = "github:xuanyuanzhifeng/dsh-plugin-agent-workflow#15f7ee6fb73ac325e2c91008df0021767e6cf199"
$pkgName = "dsh-plugin-agent-workflow"

# 1) Never pop credential prompts
$env:GIT_TERMINAL_PROMPT = "0"
$env:GCM_INTERACTIVE = "never"

# 2) pnpm must be on PATH (D:\Java\nodejs). Verify version matches the lockfile (10.x).
$pnpm = Get-Command pnpm -ErrorAction SilentlyContinue
if (-not $pnpm) { throw "pnpm not found on PATH. It lives at D:\Java\nodejs\pnpm.cmd" }
$pnpmVer = & pnpm -v
Write-Host "Using pnpm $pnpmVer ($($pnpm.Source))"

Push-Location $profileDir
try {
    # 3) Add via pnpm. Primary: github tag v0.1.0 (README-recommended).
    #    Fallbacks: full commit SHA, then a local .tgz (README's primary path) if git fails.
    $specs = @($spec, $specSha)
    $ok = $false
    foreach ($s in $specs) {
        Write-Host "`n>>> pnpm add $s (registry npmmirror) ..."
        & pnpm add $s --registry https://registry.npmmirror.com --reporter append-only
        if ($LASTEXITCODE -eq 0) { $ok = $true; break }
        Write-Host "  failed (exit $LASTEXITCODE), retrying with registry.npmjs.org ..."
        & pnpm add $s --registry https://registry.npmjs.org --reporter append-only
        if ($LASTEXITCODE -eq 0) { $ok = $true; break }
    }
    if (-not $ok) {
        Write-Host "`n>>> git channel failed; falling back to local .tgz install ..."
        $tgz = Join-Path $env:TEMP "dsh-plugin-agent-workflow-0.1.0.tgz"
        if (-not (Test-Path $tgz)) {
            Write-Host "  downloading codeload tarball (tag v0.1.0) ..."
            $env:DASH = $null
            node -e "const fs=require('fs');const u='https://codeload.github.com/xuanyuanzhifeng/dsh-plugin-agent-workflow/tar.gz/15f7ee6fb73ac325e2c91008df0021767e6cf199';fetch(u,{headers:{'User-Agent':'dsh'}}).then(async r=>{if(!r.ok)throw new Error('HTTP '+r.status);fs.writeFileSync(process.argv[1],Buffer.from(await r.arrayBuffer()))}).catch(e=>{console.error(e.message);process.exit(1)})" $tgz
            if ($LASTEXITCODE -ne 0 -or -not (Test-Path $tgz)) { throw "tarball download failed" }
        }
        & pnpm add $tgz --registry https://registry.npmmirror.com --reporter append-only
        if ($LASTEXITCODE -ne 0) { throw "pnpm add of local tarball failed" }
    }

    # 4) Verify the package landed and was built (prepare runs tsdown + tsc)
    $pkgDir = Join-Path $profileDir "node_modules\$pkgName"
    foreach ($need in @("package.json", "lib\index.js", "cordis.patch.yml")) {
        if (-not (Test-Path (Join-Path $pkgDir $need))) { throw "Missing expected file: $need" }
    }
    $installedVer = (Get-Content (Join-Path $pkgDir "package.json") -Raw | ConvertFrom-Json).version
    Write-Host "Installed $pkgName@$installedVer at $pkgDir"

    # 5) Register the bundle (package declares dsh.bundle.patch) in dsh.profile.bundles
    $pkgJson = Join-Path $profileDir "package.json"
    $nodeEdit = @'
const fs = require("fs");
const p = process.argv[1];
const j = JSON.parse(fs.readFileSync(p, "utf8"));
const bundles = j.dsh && j.dsh.profile && j.dsh.profile.bundles;
if (!Array.isArray(bundles)) throw new Error("dsh.profile.bundles not found in " + p);
if (!bundles.includes(process.argv[2])) {
  bundles.push(process.argv[2]);
  fs.writeFileSync(p, JSON.stringify(j, null, 2) + "\n");
  console.log("bundles now:", JSON.stringify(bundles));
} else {
  console.log("bundle already registered:", process.argv[2]);
}
'@
    $nodeEditPath = Join-Path $env:TEMP "dsh-bundle-edit.cjs"
    Set-Content -Path $nodeEditPath -Value $nodeEdit -Encoding UTF8
    node $nodeEditPath $pkgJson $pkgName
    Remove-Item $nodeEditPath -Force -ErrorAction SilentlyContinue

    Write-Host "`n=== DONE. Restart/refresh the DSH Web UI to see the Workflow tab. ==="
}
finally {
    Pop-Location
}
