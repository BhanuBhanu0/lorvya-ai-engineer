$ErrorActionPreference = "Continue"

$Project = "F:\Chrome\files\AI-Software-Engineer"
$ReportDir = Join-Path $Project "reports"
$Stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$Report = Join-Path $ReportDir "LORVYA_STEP2A_PREFLIGHT_$Stamp.txt"

New-Item -ItemType Directory -Path $ReportDir -Force | Out-Null

$Lines = New-Object System.Collections.Generic.List[string]

function Section([string]$Name) {
    $Lines.Add("")
    $Lines.Add(("=" * 75))
    $Lines.Add($Name)
    $Lines.Add(("=" * 75))
}

function Add([string]$Value) {
    $Lines.Add($Value)
}

Push-Location $Project

try {
    Add "LORVYA STEP 2A PREFLIGHT"
    Add "Generated: $(Get-Date)"
    Add "Mode: READ ONLY"

    Section "1. SOURCE FILE METADATA"

    $Files = @(
        "src\web\app.js",
        "src\server\server.ts",
        "src\server\conversationStore.ts",
        "tests\conversationStore.test.ts",
        "tests\conversationRoutes.test.ts"
    )

    foreach ($File in $Files) {
        if (Test-Path -LiteralPath $File) {
            $Item = Get-Item -LiteralPath $File
            Add "FILE: $File"
            Add "SIZE: $($Item.Length)"
            Add "MODIFIED: $($Item.LastWriteTime)"
            Add "SHA256: $((Get-FileHash $File -Algorithm SHA256).Hash)"
        }
        else {
            Add "MISSING: $File"
        }
    }

    Section "2. MESSAGE LIMITS"

    Select-String `
        -Path "src\server\server.ts","src\server\conversationStore.ts" `
        -Pattern "MAX_MESSAGES_PER_CONVERSATION|MAX_MESSAGE_LENGTH|messages\.length\s*>\s*200|express\.json" `
        -Context 5,8 |
        ForEach-Object {
            Add ""
            Add "$($_.Path):$($_.LineNumber)"
            $_.Context.PreContext | ForEach-Object { Add $_ }
            Add ">>> $($_.Line)"
            $_.Context.PostContext | ForEach-Object { Add $_ }
        }

    Section "3. SAVE FUNCTION"

    $AppLines = @(Get-Content "src\web\app.js")
    for ($i = 779; $i -le [Math]::Min(825,$AppLines.Count); $i++) {
        Add ("{0,5}: {1}" -f $i,$AppLines[$i-1])
    }

    Section "4. SEND TASK FLOW"

    for ($i = 930; $i -le [Math]::Min(1070,$AppLines.Count); $i++) {
        Add ("{0,5}: {1}" -f $i,$AppLines[$i-1])
    }

    Section "5. BACKEND CONVERSATION ROUTE"

    $ServerLines = @(Get-Content "src\server\server.ts")
    for ($i = 380; $i -le [Math]::Min(450,$ServerLines.Count); $i++) {
        Add ("{0,5}: {1}" -f $i,$ServerLines[$i-1])
    }

    Section "6. STORAGE CONFIGURATION"

    Add "AUTH_DATA_DIR: $env:AUTH_DATA_DIR"

    $DataFile = Join-Path $Project "data\conversations.json"

    if (Test-Path -LiteralPath $DataFile) {
        $Info = Get-Item $DataFile
        Add "DEFAULT DATA FILE EXISTS: YES"
        Add "SIZE: $($Info.Length)"
        Add "MODIFIED: $($Info.LastWriteTime)"

        try {
            $Records = @(Get-Content $DataFile -Raw | ConvertFrom-Json)
            Add "CONVERSATION COUNT: $($Records.Count)"

            foreach ($Record in $Records) {
                $Count = 0
                if ($Record.messages -is [array]) {
                    $Count = $Record.messages.Count
                }
                Add "ID: $($Record.id) | MESSAGES: $Count | UPDATED: $($Record.updatedAt)"
            }
        }
        catch {
            Add "READ ERROR: $($_.Exception.Message)"
        }
    }
    else {
        Add "DEFAULT DATA FILE DOES NOT EXIST."
    }

    Section "7. ALTERNATE STORAGE LOCATIONS"

    $Candidates = @(
        "F:\Chrome\files\AI-Software-Engineer\data\conversations.json",
        "F:\meta ai\data\conversations.json"
    )

    foreach ($Candidate in $Candidates) {
        if (Test-Path -LiteralPath $Candidate) {
            $Info = Get-Item $Candidate
            Add "FOUND: $Candidate"
            Add "SIZE: $($Info.Length)"
            Add "MODIFIED: $($Info.LastWriteTime)"
        }
        else {
            Add "NOT FOUND: $Candidate"
        }
    }

    Section "8. NODE SERVER PROCESSES"

    Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
        Where-Object {
            $_.Name -eq "node.exe" -and
            $_.CommandLine -match "server.ts|tsx"
        } |
        ForEach-Object {
            Add "PID: $($_.ProcessId)"
            Add "PARENT PID: $($_.ParentProcessId)"
            Add "COMMAND: $($_.CommandLine)"
        }

    Section "9. PORT 3000"

    Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue |
        ForEach-Object {
            Add "ADDRESS: $($_.LocalAddress)"
            Add "PORT: $($_.LocalPort)"
            Add "PID: $($_.OwningProcess)"
        }

    Section "10. PACKAGE SCRIPTS"

    $Package = Get-Content "package.json" -Raw | ConvertFrom-Json
    Add ($Package.scripts | Format-List | Out-String)

    Section "11. GIT STATUS"

    Add (git status --short --branch 2>&1 | Out-String)
    Add (git log -1 --oneline 2>&1 | Out-String)

    Section "12. CONCLUSION"

    Add "Read-only preflight completed."
    Add "No source files intentionally modified."
    Add "No conversation records intentionally modified."
    Add "No processes terminated."
}
finally {
    Pop-Location
}

$Lines | Set-Content -LiteralPath $Report -Encoding UTF8

Write-Host ""
Write-Host "STEP 2A REPORT CREATED" -ForegroundColor Green
Write-Host $Report
Write-Host "SIZE: $((Get-Item $Report).Length) bytes"
Write-Host "SOURCE MODIFICATIONS: NONE"
Write-Host "STEP 2A FINISHED."
