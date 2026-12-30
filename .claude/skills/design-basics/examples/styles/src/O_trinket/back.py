from items import *
from riso import *
import sys
U=4
CAST=[(4,79,127),(2,141,127),(17,79,147),(29,141,147),(21,79,167)]
def back():
    o=[]
    for pl in(0,1):
        b=grp(UMB,pl,f'translate({13.5*U} {8*U}) scale({.92*2} {.485*4})'.replace('scale(1.84','scale(2.0'),(5,4))
        for n,x,y in CAST: b+=grp(I[n-1][1],pl,f'translate({x*U} {y*U}) scale(.62)',(4,5))
        o.append(f'<svg xmlns="http://www.w3.org/2000/svg" width="864" height="1212"><rect width="864" height="1212" fill="#fff"/>{b}</svg>')
    return o
make(back(),864,1212,float(sys.argv[1]),sys.argv[2],shift=(1.6,-1.2),cell=3.6)
