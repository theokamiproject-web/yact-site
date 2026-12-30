#!/usr/bin/env python3
"""題名・出演者名の字が全部ある日本語書体だけを選び、見本を並べる（全書体 SIL OFL 1.1＝商用可）
準備: 作業用フォルダで  python3 jp_font.py setup          … npmから38書体を入れる（5〜15秒・約370MB。リポジトリの中では実行しない）
使う: python3 jp_font.py sheet "題名" 見本.png [--genre 会話劇] [--names "髙橋・山﨑"] [--sub "2027.6.11"]
      python3 jp_font.py check "出演者名を全部"            … 足りない字を書体ごとに出す
"""
import sys,os,re,html,subprocess,json,concurrent.futures as cf
# 名前: (日本語名, 題字の太さ, 向く公演)
F={'shippori-mincho':('しっぽり明朝','800','会話劇 文芸 本文'),'zen-old-mincho':('ZENオールド明朝','900','会話劇 文芸 本文'),'zen-antique':('ZENアンチック','400','文芸 時代劇'),'zen-antique-soft':('ZENアンチック ソフト','400','文芸 童話'),
'kaisei-tokumin':('解星 特ミン','800','時代劇 喜劇'),'kaisei-decol':('解星 デコール','700','レトロ 童話'),'kaisei-opti':('解星 オプティ','700','レトロ 文芸'),'kaisei-harunoumi':('解星 春の海','700','時代劇 文芸'),
'hina-mincho':('ひな明朝','400','文芸 童話'),'new-tegomin':('ニューテゴミン','400','怪談 民話'),'biz-udpmincho':('BIZ UDP明朝','700','本文'),'sawarabi-mincho':('さわらび明朝','400','文芸'),
'yuji-syuku':('佑字 粛','400','時代劇 民話'),'yuji-boku':('佑字 朴','400','時代劇 民話 怪談'),'yuji-mai':('佑字 舞','400','時代劇 怪談'),'potta-one':('ポッタ One','400','喜劇 民話'),
'dela-gothic-one':('デラゴシック','400','喜劇 音楽劇 児童'),'zen-kaku-gothic-new':('ZEN角ゴシック New','900','会話劇 本文'),'noto-sans-jp':('Noto Sans JP（源ノ角）','900','会話劇 本文'),'ibm-plex-sans-jp':('IBM Plex Sans JP','700','会話劇 本文'),
'biz-udpgothic':('BIZ UDPゴシック','700','本文'),'line-seed-jp':('LINE Seed JP','800','児童 本文'),'m-plus-1p':('M PLUS 1p','900','会話劇 本文'),'zen-maru-gothic':('ZEN丸ゴシック','900','児童 童話 本文'),'kiwi-maru':('キウイ丸','500','児童 童話 レトロ'),
'stick':('ステッキ','400','実験 レトロ'),'shippori-antique':('しっぽりアンチック','400','レトロ 児童'),'mochiy-pop-one':('モッチーポップ','400','児童 喜劇'),'hachi-maru-pop':('はちまるポップ','400','児童'),'yomogi':('よもぎフォント','400','児童 民話'),
'yusei-magic':('Yusei Magic','400','喜劇 児童'),'klee-one':('クレー One','600','会話劇 童話'),'zen-kurenaido':('ZEN紅道','400','会話劇 文芸'),'dotgothic16':('ドットゴシック16','400','実験 SF'),
'reggae-one':('レゲエ One','400','活劇 喜劇'),'rocknroll-one':('ロックンロール One','400','音楽劇 児童'),'rampart-one':('ランパート One','400','音楽劇 喜劇'),'train-one':('トレイン One','400','実験 音楽劇')}
D='node_modules/@fontsource'
def cmap(n):
    from fontTools.ttLib import TTFont
    w=F[n][1];c=set()
    for x in sorted(set(re.findall(r'url\(\./(files/[^)]+?\.woff2)\)',open(f'{D}/{n}/{w}.css').read()))): c|=set(TTFont(f'{D}/{n}/{x}',lazy=True).getBestCmap())
    return n,c
def opt(k,d=''): return sys.argv[sys.argv.index('--'+k)+1] if '--'+k in sys.argv else d
def main():
    m=sys.argv[1] if len(sys.argv)>1 else ''
    if m=='setup':
        if not os.path.exists('package.json'): subprocess.run(['npm','init','-y'],stdout=subprocess.DEVNULL,check=True)
        subprocess.run(['npm','i','--silent','--no-audit','--no-fund']+['@fontsource/'+n for n in F],check=True);return print(len(F),'書体を入れた')
    if m not in('sheet','check') or len(sys.argv)<3: return print(__doc__)
    if not os.path.isdir(D): sys.exit('先に setup を実行する（このフォルダに書体がない）')
    t=sys.argv[2];need={c for c in t+opt('names') if not c.isspace()}
    g=opt('genre');pick=[n for n in F if not g or g in F[n][2].split()]
    if not pick: sys.exit('--genre は: '+' '.join(sorted({x for v in F.values() for x in v[2].split()})))
    with cf.ProcessPoolExecutor(4) as e: C=dict(e.map(cmap,pick))
    ok=[];
    for n in pick:
        miss=''.join(sorted(c for c in need if ord(c) not in C[n]));print(('NG   ' if miss else 'OK   ')+F[n][0]+(f'　ない字: {miss}' if miss else ''))
        if not miss: ok.append(n)
    print(f'{len(ok)}/{len(pick)}書体がすべての字を持つ')
    if m=='check' or not ok: return
    out=sys.argv[3];e=html.escape;k=max(len(t),1);col=2 if k>5 else 3 if k>3 else 4;w=1600//col-24;z=min(int((w-40)/k),150)
    css=''.join(f'<link rel=stylesheet href="{D}/{n}/{F[n][1]}.css">' for n in ok)
    fam={n:re.search(r"font-family: '([^']+)'",open(f'{D}/{n}/{F[n][1]}.css').read())[1] for n in ok}
    cell=''.join(f'<div><b style="font:{F[n][1]} {z}px/1.25 \'{fam[n]}\'">{e(t)}</b>'+(f'<i style="font:{F[n][1]} 22px/1.5 \'{fam[n]}\'">{e(opt("sub"))} {e(opt("names"))}</i>' if opt('sub')or opt('names') else '')+f'<s>{e(F[n][0])}　{F[n][1]}　{F[n][2]}</s></div>' for n in ok)
    open('.sheet.html','w').write(f'<meta charset=utf-8>{css}<style>body{{margin:0;padding:24px;width:1600px;box-sizing:border-box;background:#fff;color:#151515;display:grid;grid-template-columns:repeat({col},1fr);gap:0 24px}}div{{border-top:1px solid #bbb;padding:16px 0 22px;min-width:0}}b,i,s{{display:block;white-space:nowrap;font-style:normal;text-decoration:none}}s{{font:15px "Noto Sans CJK JP",sans-serif;color:#555;margin-top:10px}}</style>{cell}')
    js="const{chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:900}});await p.goto('file://'+process.cwd()+'/.sheet.html',{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);const o=await p.evaluate(()=>[...document.querySelectorAll('b')].filter(x=>x.scrollWidth>x.clientWidth+1).length);if(o)console.log('注意 枠からはみ出した見本 '+o);const f=await p.evaluate(()=>[...document.fonts].filter(x=>x.status=='error').length);if(f)console.log('NG 読めない書体ファイル '+f);await p.screenshot({path:process.argv[1],fullPage:true});await b.close()})()"
    subprocess.run(['node','-e',js,out],check=True);print(out)
if __name__=='__main__': main()
