# 恋与 BUAA · 本地双人试音

打开「发行版/固定声线试听/双人试音室.html」即可在同一句上对比三个版本。页面内嵌 39 条音频，可离线打开。选择「连播」从第一句开始，播放中点另一个版本会从当前句的开头切换。第十句起包含早班车结局剧透。

## 本机重新试音

在本目录用 PowerShell 运行以下命令。第一条读杰克·苏，第二条读周粥，第三条用 Kokoro 读同样的说话人。省略角色与文字可重做对应模型的 13 句。命令只写入试音目录。自定义句会覆盖同一角色上次的自定义 WAV。

```powershell
./试音.ps1 -Engine qwen -Role jack -Text '学姐，这条路，咱俩再走一遍呗。'
./试音.ps1 -Engine qwen -Role zhou -Text '那你走慢一点，耳机线就这么长。'
./试音.ps1 -Engine kokoro -Role zhou -Text '那你走慢一点，耳机线就这么长。'
```

千问在本机使用 RTX 3090，取官方 [Qwen3-TTS 0.6B CustomVoice](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice) 的 Dylan 和 Serena。使用 qwen-tts 0.1.1、PyTorch 2.9.1+cu128 和 transformers 4.57.3。固定随机种子 311 和台词顺序。生成采用采样，改变批次、文本或硬件后可能出现轻微语调差异。当前环境未安装 FlashAttention 和 SoX 命令行工具。这批台词用 SDPA 推理，直接写入 WAV，用 FFmpeg 转码。

Kokoro 使用 [1.1 中文版](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) 的 [sherpa-onnx 量化包](https://github.com/k2-fsa/sherpa-onnx/issues/1942)，CPU 推理。以 60 和 34 号音色为主，各混入少量 68 和 26 号音色。prepare_styles.py 用 PyTorch 拟合两张说话人嵌入表的秩 4 增量，收窄短句随长度变化带来的音色偏差。导出的 jack.npz、zhou.npz 仅适配这版 voices.bin。它们不能作为千问或其他框架的通用 LoRA 加载。未用人物录音微调。推理时对 ONNX 里的两处噪声源设定种子，每句单独初始化。

## 文件与复测

本机缓存放在「打包/work/voice15」，包含 qwen06、qenv、lib、kokoro-int8-multi-lang-v1_1、profiles。试音脚本依赖本机已配置的环境。代码仓库不包含模型。两个引擎都只读本地文件，无需把台词发给服务端。两次独立进程的逐句 WAV 位于 fixed 和 qwen-samples，文件名带 .check 的是第二次结果。compare.py 从这两个目录和「冬日篇/音频」读取片段，重建试音页。只读原游戏，不会替换正式版配音。

本机验证覆盖两场共 13 句。千问和 Kokoro 均通过同一批次、同一环境的重启复测。这只验证同一句的可复现性。不同台词间的角色连贯度请听连播。千问男声偶尔加轻微尾音，Kokoro 的部分短句偏平。

## v1.5 游戏配音

仅重打包时直接使用已导出的 MP3。要在已准备好模型的本机上重建，可从打包/work/voice15 运行。dialogue.cjs 读取叠加后的游戏脚本，跳过表情包、旁白和自定义称呼。13 句取自 qwen-samples，其余 200 句按长度分组。补录脚本按 pickups.json 的顺序生成三组备选，由 chosen.json 指向最终片段。

```powershell
$env:PYTHONPATH=''
./qenv/Scripts/python.exe -X utf8 ../../voice/local-tts/render_game.py
./qenv/Scripts/python.exe -X utf8 ../../voice/local-tts/render_game.py pickups.json
./qenv/Scripts/python.exe -X utf8 ../../voice/local-tts/mix_game.py
```

为支持中断后继续，首次生成的分组存在时会跳过。更新剧本后请将 full 移到备份目录，重新生成并重新审核选片。更改 13 句试听之一，还需要同步更新 sideb-cues.json 并重新生成试音。mix_game.py 只更新千问目录，不会覆盖旧配音。
