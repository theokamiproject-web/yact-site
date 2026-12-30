import os,sys,json;H=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[H+'/../../scripts',H+'/../lettering']
from block_kanji import *;from block_sample import hana
g=3.4
def P(k):return re.search(r' d="([^"]+)"',k.paths({'a':'x','b':'x'})).group(1)
import re
h=hana();s=Block(g);X=211
s.rect(X,26,120,20);s.disc(X+30,11.4,11.4);s.disc(X+90,11.4,11.4);s.rect(X+8,52,104,98,(0,26,0,0));s.weld(s.box(X+34,40,24,16));[s.hole(s.box(X+31,y,58,10,5)) for y in(70,97,124)]
l=Block(g);l.stroke([(181,54.4),(181,172),(6000,172)],38,r=44,lines=5,duty=.6,gap=0)
json.dump(dict(hana=P(h),kubi=P(s),line=P(l)),open('parts.json','w'))
