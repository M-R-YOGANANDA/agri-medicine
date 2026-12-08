<#
.SYNOPSIS
    Configures safe Windows Firewall rules for AgriBot on Private LAN/Wi-Fi networks only.
    Must be run once as Administrator if Android phones on the same Wi-Fi cannot connect.
.DESCRIPTION
    Does NOT disable Windows Firewall and does NOT expose backend ports on Public networks.
    Adds inbound Private-profile rules for:
      - TCP 3001 (AgriBot Express API Gateway)
      - TCP 8000 (AgriBot FastAPI Backend)
      - UDP 5353 (mDNS/DNS-SD discovery traffic)
#>

$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole(
    [Security.Principal.WindowsBuiltInRole]::Administrator
)

if (-not $isAdmin) {
    Write-Host "[ERROR] Administrator privileges are required to add Windows Firewall rules." -ForegroundColor Red
    Write-Host "Right-click PowerShell and choose 'Run as Administrator', then run:" -ForegroundColor Yellow
    Write-Host "  powershell -ExecutionPolicy Bypass -File `"$PSCommandPath`"" -ForegroundColor Cyan
    exit 1
}

function Ensure-FirewallRule {
    param(
        [string]$RuleName,
        [string]$Protocol,
        [string]$LocalPort
    )

    $existing = netsh advfirewall firewall show rule name="$RuleName" 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "[OK] Rule already exists: $RuleName ($Protocol $LocalPort, Private)" -ForegroundColor Green
        return
    }

    netsh advfirewall firewall add rule `
        name="$RuleName" `
        dir=in `
        action=allow `
        protocol=$Protocol `
        localport=$LocalPort `
        profile=private `
        enable=yes | Out-Null

    if ($LASTEXITCODE -eq 0) {
        Write-Host "[ADDED] $RuleName ($Protocol $LocalPort, Private profile only)" -ForegroundColor Cyan
    } else {
        Write-Host "[FAILED] Could not add rule $RuleName" -ForegroundColor Red
    }
}

Write-Host "Configuring AgriBot Windows Firewall rules (Private network profile only)..." -ForegroundColor White
Ensure-FirewallRule -RuleName "AgriBot Express Gateway (TCP 3001 - Private)" -Protocol "TCP" -LocalPort "3001"
Ensure-FirewallRule -RuleName "AgriBot FastAPI Backend (TCP 8000 - Private)" -Protocol "TCP" -LocalPort "8000"
Ensure-FirewallRule -RuleName "AgriBot mDNS Discovery (UDP 5353 - Private)" -Protocol "UDP" -LocalPort "5353"

Write-Host ""
Write-Host "Done! Make sure your current Wi-Fi network profile in Windows Settings is set to 'Private'." -ForegroundColor Yellow
