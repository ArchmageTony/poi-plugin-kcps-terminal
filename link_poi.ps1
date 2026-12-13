#Requires -Version 5.1
[CmdletBinding()]
param([switch]$Unlink)

$ErrorActionPreference = 'Stop'
if (Get-Process -Name poi -ErrorAction SilentlyContinue) {
    throw 'Exit poi before changing the plugin link.'
}

$parent = Join-Path $env:APPDATA 'poi\plugins-extra\node_modules'
$name = 'poi-plugin-kcps-terminal'
$link = Join-Path $parent $name
if (-not (Test-Path -LiteralPath $parent -PathType Container)) {
    throw "Missing poi plugin directory: $parent"
}
$existing = Get-ChildItem -LiteralPath $parent -Force | Where-Object Name -eq $name
if ($existing) {
    if ($existing.LinkType -ne 'Junction' -or @($existing.Target)[0] -ne $PSScriptRoot) {
        throw "Refusing to replace an unrelated item: $link"
    }
    if ($Unlink) {
        [IO.Directory]::Delete($link)
        Write-Output "Removed junction: $link"
    } else {
        Write-Output "Already linked: $link -> $PSScriptRoot"
    }
    return
}
if ($Unlink) { return }
if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'index.es') -PathType Leaf)) {
    throw 'Build the fork with npm run build first.'
}
New-Item -ItemType Junction -Path $link -Target $PSScriptRoot | Out-Null
Write-Output "Linked: $link -> $PSScriptRoot"
