from PIL import Image,ImageDraw
from produce import font,A,G,R,M,W,K,D,Y,B
for key,part,tit,num in [('lab','THE FULL STORY','The price of','waiting.'),('risk','RISK / REWARD','The cost of','$1.39'),('reclaim','PRICE ACTION','Back above','the line.')]:
 w,h=(1280,720) if key=='lab' else (720,1280)
 wide=w>h
 im=Image.new('RGB',(w,h),K);d=ImageDraw.Draw(im)
 def label(x,y,t,size,f,c):d.text((x,y),t,font=font(size,f),anchor='lm',fill=c)
 left=58 if wide else 40
 label(left,67,'///  BOILER ROOM',32,0,A);label(w-221,67,'NVDA  •  1D',24,2,W)
 d.line((left,114,w-left,114),fill='#43535e',width=2)
 x=715 if wide else 77;y=182 if wide else 634
 for j in range(6):d.line((x-20,y+j*75,x+485,y+j*75),fill='#23303c')
 for j,(_,o,hi,lo,c,_) in enumerate(B):
  X=x+j*100+30;col=G if c>o else R
  def yy(v):return y+(135-v)*34
  d.line((X,yy(hi),X,yy(lo)),fill=col,width=4)
  d.rectangle((X-28,yy(max(o,c)),X+28,yy(min(o,c))),fill=col)
 level=yy(126.54)
 for i in range(0,492,16):d.line((x-15+i,level,x-7+i,level),fill=A,width=3)
 d.ellipse((x+375,level-70,x+485,level+40),outline=A,width=4)
 label(left,188 if wide else 218,part,23,2,M)
 label(left,303 if wide else 328,tit,92 if wide else 89,0,W)
 label(left,445 if wide else 465,num,131 if key!='risk' else 165,3 if key!='risk' else 1,Y if key=='risk' else A)
 label(left,h-70,'DEC 07 – 11, 2026     /     MARKET STUDIES',21,2,M)
 im.save('public/'+key+'.jpg',quality=94)
