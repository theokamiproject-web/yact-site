"""告知動画の点検：長さ・カット・最初のカット・最後の保持・読む速さ・隠れる範囲。 基準は references/reel.md
  python3 reel_check.py 動画.mp4 [字幕.csv] [--out 点検.png]
  字幕.csv は 1行「開始秒,終了秒,文字」。開始は文字が全部出そろった時刻
"""
import sys,subprocess,json,csv,numpy as np
from PIL import Image,ImageDraw
a=[x for x in sys.argv[1:] if not x.startswith('--')];out=sys.argv[sys.argv.index('--out')+1] if '--out' in sys.argv else 'reel_check.png'
if out in a:a.remove(out)
v=a[0];p=json.loads(subprocess.check_output(['ffprobe','-v','0','-show_streams','-show_format','-of','json',v]))
s=[x for x in p['streams'] if x['codec_type']=='video'][0];W,H=s['width'],s['height'];n,d=map(int,s['r_frame_rate'].split('/'));fps=n/d;T=float(p['format']['duration'])
snd=any(x['codec_type']=='audio' for x in p['streams']);w,h=(72,128) if H>W else (128,72)
raw=subprocess.run(['ffmpeg','-v','error','-i',v,'-vf',f'scale={w}:{h}:flags=area','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
f=np.frombuffer(raw,np.uint8).reshape(-1,h,w,3).astype(float)
df=np.abs(np.diff(f,axis=0)).mean((1,2,3));med=np.array([np.median(df[max(0,i-8):i+9]) for i in range(len(df))])
c=[i+1 for i in range(len(df)) if df[i]>18 and df[i]>5*med[i]+4 and df[i]==df[max(0,i-5):i+6].max()]   # カット＝前後より突出した変化
t=[0]+[i/fps for i in c]+[T];L=np.diff(t);ng=0
def r(ok,m,warn=False):
    global ng;ng+=(not ok and not warn);print(('OK  ' if ok else '要確認 ' if warn else 'NG  ')+m)
print(f'{W}x{H} {fps:.0f}fps 音{"あり" if snd else "なし"}  カット {["%.1f"%x for x in t[1:-1]]}')
r(15<=T<=30,f'長さ {T:.1f}秒（予告15〜30、40を超えると説明になる）',warn=6<=T<=41)
r(True,f'場面 {len(L)}、平均 {T/len(L):.1f}秒（予告の中央値5.1秒、1分に{len(c)/T*60:.0f}回）')
r(len(c)==0 or 1.5<=t[1]<=4.5,f'最初のカット {t[1]:.1f}秒（中央値3.6）',warn=True)
r(L[-1]>=5,f'最後の場面 {L[-1]:.1f}秒（文字が出そろってから3秒以上、できれば5秒）')
if len(a)>1:
    S=[(float(x[0]),float(x[1]),x[2]) for x in csv.reader(open(a[1],encoding='utf-8')) if x]
    r(S[0][0]<=1,f'最初の文字が読める時刻 {S[0][0]:.1f}秒（1秒以内。無音で流れてくるため）')
    for q,e,x in S:
        k=len([z for z in x if not z.isspace() and z not in '、。「」『』']);r(k/(e-q)<=4,f'{k}字/{e-q:.1f}秒＝1秒{k/(e-q):.1f}字（4字まで）「{x}」')
# 場面ごとの代表コマに、アプリの表示で隠れる範囲を重ねる
M=[min(T-.05,(x+y)/2) for x,y in zip(t,t[1:])];M[-1]=T-.3;im=[]
for m in M[:8]:
    b=subprocess.run(['ffmpeg','-v','error','-ss',f'{m:.2f}','-i',v,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    g=Image.frombytes('RGB',(W,H),b).convert('RGBA');o=Image.new('RGBA',g.size);q=ImageDraw.Draw(o)
    if H>W:
        k=W/1080
        for bx in[(0,0,W,250*k),(0,H-420*k,W,H),(W-130*k,250*k,W,H-420*k)]:q.rectangle(bx,fill=(0,120,255,70))
    im.append(Image.alpha_composite(g,o).convert('RGB').resize((int(640*W/H),640)))
S=Image.new('RGB',(sum(i.width+8 for i in im),640),'#888');x=0
for i in im:S.paste(i,(x,0));x+=i.width+8
S.save(out);print('隠れる範囲を重ねた確認画像:',out,'（青に文字が入っていないか目で見る）');print(f'NG {ng}件')
