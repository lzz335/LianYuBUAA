using System;
using System.IO;
using System.Reflection;
using System.Drawing;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
[assembly:AssemblyTitle("第五首之后，还来吗？")]
[assembly:AssemblyProduct("第五首之后，还来吗？ · 冬日篇")]
[assembly:AssemblyVersion("1.5.1.0")]
internal static class Entry {
    internal static string Folder;
    internal static string Test;
    internal static readonly Assembly Exe=Assembly.GetExecutingAssembly();
    [System.Runtime.InteropServices.DllImport("user32.dll")]
    static extern bool SetProcessDPIAware();
    internal static byte[] FileBytes(string name){
        using(var s=Exe.GetManifestResourceStream(name)){
            using(var m=new MemoryStream()){s.CopyTo(m);return m.ToArray();}
        }
    }
    [STAThread] static int Main(string[] args){
        Test=args.Length==1 && (args[0]=="--check1" || args[0]=="--check2")?args[0]:null;
        try {
            Folder=Test==null?Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"FifthSongWinter"):Path.Combine(Path.GetTempPath(),"FifthSongTestAudio151");
            Directory.CreateDirectory(Folder);
            AppDomain.CurrentDomain.AssemblyResolve+=delegate(object sender,ResolveEventArgs e){
                string n=new AssemblyName(e.Name).Name;
                if(n=="Microsoft.Web.WebView2.Core"||n=="Microsoft.Web.WebView2.WinForms")return Assembly.Load(FileBytes(n+".dll"));
                return null;
            };
            SetProcessDPIAware();
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new WinterWindow());
        } catch(Exception ex){Fail(ex);}
        return Environment.ExitCode;
    }
    public static void Fail(Exception e){
        Environment.ExitCode=1;
        if(Test!=null)File.WriteAllText(Path.Combine(Folder,"check.txt"),e.ToString());
        else MessageBox.Show("无法启动游戏。请确认已安装 Microsoft Edge WebView2 运行时。\n"+e.Message,"第五首之后，还来吗？");
    }
}
internal sealed class WinterWindow:Form{
    const string Origin="https://winter.example/";
    WebView2 panel;
    Rectangle oldBounds;
    FormWindowState oldState;
    public WinterWindow(){
        Text="第五首之后，还来吗？  ·  冬日篇 有声版";
        StartPosition=FormStartPosition.CenterScreen;
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor=Color.FromArgb(23,38,61);
        var area=Screen.PrimaryScreen.WorkingArea;
        int w=Math.Min(1440,Math.Min(area.Width*9/10,(area.Height-110)*16/9));
        ClientSize=new Size(w,w*9/16);MinimumSize=new Size(600,380);
        if(Entry.Test!=null){ShowInTaskbar=false;Opacity=0;}
        Shown+=Start;
    }
    async void Start(object sender,EventArgs e){
        try{
            string loader=Path.Combine(Entry.Folder,"Loader-2903-x64");
            Directory.CreateDirectory(loader);
            string dll=Path.Combine(loader,"WebView2Loader.dll");
            var bytes=Entry.FileBytes("WebView2Loader.dll");
            if(!File.Exists(dll)||!System.Linq.Enumerable.SequenceEqual(File.ReadAllBytes(dll),bytes))File.WriteAllBytes(dll,bytes);
            CoreWebView2Environment.SetLoaderDllFolderPath(loader);
            var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(Entry.Folder,"Profile"));
            if(IsDisposed)return;
            panel=new WebView2{Dock=DockStyle.Fill,DefaultBackgroundColor=BackColor};
            Controls.Add(panel);
            await panel.EnsureCoreWebView2Async(env);
            var core=panel.CoreWebView2;
            if(Entry.Test!=null)core.IsMuted=true;
            core.Settings.AreDefaultContextMenusEnabled=false;
            core.Settings.IsZoomControlEnabled=false;
            core.Settings.AreDevToolsEnabled=false;
            core.Settings.AreBrowserAcceleratorKeysEnabled=false;
            core.Settings.IsStatusBarEnabled=false;
            core.Settings.IsWebMessageEnabled=false;
            core.Settings.IsSwipeNavigationEnabled=false;
            core.NewWindowRequested+=(s,a)=>a.Handled=true;
            core.NavigationStarting+=(s,a)=>a.Cancel=a.Uri!=Origin+"index.html";
            core.PermissionRequested+=(s,a)=>a.State=CoreWebView2PermissionState.Deny;
            core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
            core.WebResourceRequested+=(s,a)=>{
                string url=a.Request.Uri;
                if(url.StartsWith(Origin,StringComparison.Ordinal)){
                    string file=url.Substring(Origin.Length);
                    if(file=="index.html"||file.EndsWith(".png",StringComparison.Ordinal)){
                        var stream=Entry.Exe.GetManifestResourceStream("game."+file);
                        if(stream!=null){
                            var copy=new MemoryStream();
                            using(stream){stream.CopyTo(copy);}
                            copy.Position=0;
                            a.Response=env.CreateWebResourceResponse(copy,200,"OK","Content-Type: "+(file=="index.html"?"text/html; charset=utf-8":"image/png")+"\r\nCache-Control: no-store");
                            return;
                        }
                    }
                }
                a.Response=env.CreateWebResourceResponse(null,404,"Not Found","Content-Type: text/plain");
            };
            core.ContainsFullScreenElementChanged+=(s,a)=>{
                if(core.ContainsFullScreenElement){
                    oldState=WindowState;oldBounds=oldState==FormWindowState.Normal?Bounds:RestoreBounds;
                    var screen=Screen.FromControl(this);
                    WindowState=FormWindowState.Normal;FormBorderStyle=FormBorderStyle.None;Bounds=screen.Bounds;
                }else{
                    FormBorderStyle=FormBorderStyle.Sizable;Bounds=oldBounds;WindowState=oldState;
                }
            };
            core.NavigationCompleted+=Loaded;core.Navigate(Origin+"index.html");panel.Focus();
        }catch(Exception ex){Entry.Fail(ex);Close();}
    }
    async void Loaded(object sender,CoreWebView2NavigationCompletedEventArgs ev){
        try{
            if(!ev.IsSuccess)throw new Exception(ev.WebErrorStatus.ToString());
            if(Entry.Test==null)return;
            await Task.Delay(480);
            var core=panel.CoreWebView2;
            var log=await core.ExecuteScriptAsync("[$('view').naturalWidth,Object.keys(story).length,mode]");
            if(!log.Contains("1672")||!log.Contains("52"))throw new Exception(log);
            if(Entry.Test=="--check1"){
                await core.ExecuteScriptAsync("$('start').click();while(path.at(-1)==='hello')next();for(let j=0;j<8;j++)next();$('save').click();$('content').querySelectorAll('button')[1].click()");
            }else{
                string progress=await core.ExecuteScriptAsync("data.slots[0].i");
                if(progress!="8")throw new Exception("save check "+progress);
                await core.ExecuteScriptAsync("$('resume').click();$('content').querySelectorAll('button')[1].click()");
            }
            await core.ExecuteScriptAsync("unlock();repeatVoice()");
            await Task.Delay(480);
            var result=await core.ExecuteScriptAsync("[i,$('sprite').naturalWidth,$('line').textContent]");
            if(!result.StartsWith("[8,1086,"))throw new Exception("scene check "+result);
            string playback=await core.ExecuteScriptAsync("[voice.currentTime>0,decks[active].currentTime>0,voiceKey,Object.keys(theme).length]");
            if(!playback.StartsWith("[true,true,"))throw new Exception("playback check "+playback);
            result+=playback;
            await core.ExecuteScriptAsync("load({path:['spring'],i:2})");
            await Task.Delay(600);
            var piano=await core.ExecuteScriptAsync("[active,decks.dusk.currentTime>0,Math.round(decks.dusk.duration*10)]");
            if(piano!="[\"dusk\",true,962]")throw new Exception("piano "+piano);
            await core.ExecuteScriptAsync("next()");
            await Task.Delay(1350);
            if(await core.ExecuteScriptAsync("decks.dusk.paused&&decks.dusk.volume===0")!="true")throw new Exception("piano fade");
            result+=piano;
            var map=await core.ExecuteScriptAsync(@"(()=>{
                load({path:['start','keep','fork','snow','dating'],i:1});
                $('timeline').click();
                const count=document.querySelectorAll('.mapJump').length;
                document.querySelectorAll('.mapJump')[1].click();
                const good=path.join('/')==='start/keep/fork'&&!$('ask').hidden;
                $('timeline').click();$('undoRewind').click();
                return [count,good,path.at(-1),i]
            })()");
            if(map!="[3,true,\"dating\",1]")throw new Exception("story map "+map);
            result+=map;
            using(var fs=File.Create(Path.Combine(Entry.Folder,"screen.png")))await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,fs);
            File.WriteAllText(Path.Combine(Entry.Folder,"check.txt"),Entry.Test+" OK "+log+" "+result);
            Close();
        }catch(Exception ex){Entry.Fail(ex);Close();}
    }
}
