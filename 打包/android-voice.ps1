$ErrorActionPreference="Stop"
Set-Location $PSScriptRoot
function Confirm-BuildStep { if($LASTEXITCODE -ne 0){ throw "构建失败，退出码 $LASTEXITCODE" } }
New-Item -ItemType Directory -Path '../发行版/有声版-v1.2' -Force | Out-Null
node prepare-voice.cjs
Confirm-BuildStep
& ./icons.ps1
$tools='cache/android-15'
$sdk='cache/android-35/android.jar'
$out='../发行版/有声版-v1.2/第五首之后-冬日篇-v1.2.apk'
& "$tools/aapt2.exe" compile --dir work/res -o work/res.zip
Confirm-BuildStep
& "$tools/aapt2.exe" link -I $sdk -A work/voiced --manifest voice/AndroidManifest.xml -o work/unpacked.apk work/res.zip
Confirm-BuildStep
javac -encoding UTF-8 --release 8 -classpath $sdk -d work/classes voice/GameActivity.java
Confirm-BuildStep
jar cf work/game.jar -C work/classes .
Confirm-BuildStep
java -cp "$tools/lib/d8.jar" com.android.tools.r8.D8 --release --min-api 26 --lib $sdk --output work work/game.jar
Confirm-BuildStep
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::Open("$PSScriptRoot/work/unpacked.apk",[IO.Compression.ZipArchiveMode]::Update)
try{[IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,"$PSScriptRoot/work/classes.dex","classes.dex",[IO.Compression.CompressionLevel]::NoCompression)|Out-Null}finally{$zip.Dispose()}
& "$tools/zipalign.exe" -f 4 work/unpacked.apk work/aligned.apk
Confirm-BuildStep
New-Item -ItemType Directory -Path private -Force|Out-Null
$key="private/winter.p12"
$cred="private/winter.dpapi"
if(!(Test-Path $cred)){
 if(Test-Path $key){throw "缺少原签名凭据"}
 $bytes=[byte[]]::new(32)
 [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
 ConvertTo-SecureString ([Convert]::ToBase64String($bytes)) -AsPlainText -Force | ConvertFrom-SecureString | Set-Content $cred -Encoding ASCII
}
$secret=Get-Content $cred | ConvertTo-SecureString
try{
 $env:FIFTH_SIGN_PASS=[System.Net.NetworkCredential]::new("",$secret).Password
 if(!(Test-Path $key)){
  keytool -genkeypair -alias winter -keyalg RSA -keysize 3072 -validity 12000 -keystore $key -storetype PKCS12 -storepass:env FIFTH_SIGN_PASS -keypass:env FIFTH_SIGN_PASS -dname 'CN=Fifth Song Winter'
  Confirm-BuildStep
 }
 java -jar "$tools/lib/apksigner.jar" sign --ks $key --ks-key-alias winter --ks-pass env:FIFTH_SIGN_PASS --v4-signing-enabled false --out $out work/aligned.apk
 Confirm-BuildStep
}finally{Remove-Item Env:FIFTH_SIGN_PASS -ErrorAction SilentlyContinue}
java -jar "$tools/lib/apksigner.jar" verify --verbose $out
Confirm-BuildStep
& "$tools/zipalign.exe" -c 4 $out
Confirm-BuildStep
& "$tools/aapt2.exe" dump badging $out
Confirm-BuildStep
Get-Item $out | Select-Object Name,Length


