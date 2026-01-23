$ErrorActionPreference = 'Stop'

function Test-NoThrow {
  param (
    [string]$Path,
    [string]$Label
  )

  if (-not (Test-Path $Path)) {
    return
  }

  $matches = & rg -n "\bthrow\b" $Path 2>$null
  if ($LASTEXITCODE -eq 0 -and $matches) {
    Write-Host "Found 'throw' in $Label:"
    $matches | ForEach-Object { Write-Host $_ }
    exit 1
  }
}

Test-NoThrow -Path "src" -Label "backend src"
Test-NoThrow -Path "Explorer\\src\\app" -Label "frontend src/app"

Write-Host "No manual 'throw' statements found."
