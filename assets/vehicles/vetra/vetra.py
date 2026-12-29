"""Procedural sport coupe. Length along +X, left +Y, up +Z. One unit = one metre."""
bl_info = {"name":"Vetra • Street Coupe", "author":"Kurjeris", "version":(1,0,0),
           "blender":(4,5,0), "location":"Add > Mesh > Vetra", "category":"Add Mesh"}

import bpy
import math
from math import sin, cos, pi, sqrt, exp
from mathutils import Vector

def span(a,b,n):
    return [a+(b-a)*i/n for i in range(n+1)]

def mix(a,b,t):
    return a+(b-a)*t

def clamp(x):
    return max(0,min(1,x))

def smooth(x):
    x=clamp(x)
    return x*x*(3-2*x)

def profile(keys,x):
    # Shape-preserving Hermite splines through measured stations
    def slope(i):
        if i<=0 or i>=len(keys)-1:
            return 0
        (a,b),(c,d),(e,f)=keys[i-1:i+2]
        u,v=(d-b)/(c-a),(f-d)/(e-c)
        return 2*u*v/(u+v) if u*v>0 else 0
    if x<=keys[0][0]:
        return keys[0][1]
    for i,((a,b),(c,d)) in enumerate(zip(keys,keys[1:])):
        if x<=c:
            t=(x-a)/(c-a)
            return mix(b,d,smooth(t))+(c-a)*t*(1-t)*((1-t)*slope(i)-t*slope(i+1))
    return keys[-1][1]

def rgb(hexcode):
    return tuple(((int(hexcode[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))+(1,)

def palette():
    result={}
    for name,color,metal,rough in [
        ('Acid','82EB00',.26,.235),('Edge','508808',.33,.27),
        ('Carbon','252629',.31,.26),('Trim','101218',.14,.36),
        ('Grille','08090B',.05,.55),('Tyre','212124',.02,.64),
        ('Glass','242325',.21,.19),('Cobalt','2464AA',.33,.225),
        ('Ice','E7F5FF',.26,.23),('Chrome','D3DAE0',.83,.18),
        ('Alloy','A4A6A5',.65,.27),('Steel','4D5460',.64,.35),
        ('Lens','627FA2',.59,.145),('LED','DBF6FF',.28,.13),
        ('Ruby','B50B1D',.39,.215),('Brake','FC2336',.22,.19),
        ('Amber','FF830D',.23,.21)]:
        m=bpy.data.materials.new('Vetra / '+name)
        m.use_nodes=True
        m.diffuse_color=rgb(color)
        m.metallic=metal
        m.roughness=rough
        bs=m.node_tree.nodes.get('Principled BSDF')
        for k,v in [('Base Color',rgb(color)),('Metallic',metal),('Roughness',rough)]:
            bs.inputs[k].default_value=v
        if name in ('Acid','Carbon','Glass','Ruby','Cobalt','Ice'):
            bs.inputs['Coat Weight'].default_value=.35
            bs.inputs['Coat Roughness'].default_value=.17
        if name in ('LED','Brake','Amber'):
            bs.inputs['Emission Color'].default_value=rgb(color)
            bs.inputs['Emission Strength'].default_value=.7 if name=='LED' else .32
        result[name]=m
    return result

X,Y,Z=Vector((1,0,0)),Vector((0,1,0)),Vector((0,0,1))

class Part:
    def __init__(self):
        self.v,self.f,self.mat,self.smooth=[],[],[],[]
    def face(self,ids,m,n=None,sm=False):
        ids=list(dict.fromkeys(ids))
        if len(ids)<3:
            return
        if n is not None:
            a,b,c=(self.v[i] for i in ids[:3])
            if (b-a).cross(c-a).dot(n)<0:
                ids.reverse()
        self.f.append(ids)
        self.mat.append(m)
        self.smooth.append(sm)
    def grid(self,m,U,V,fn,n=None,sm=True,loop=False):
        rows=[]
        for u in U:
            row=[]
            for v in V:
                row.append(len(self.v))
                self.v.append(Vector(fn(u,v)))
            rows.append(row)
        for i,(r,q) in enumerate(zip(rows,rows[1:]+rows[:int(loop)])):
            for j in range(len(V)-1):
                self.face([r[j],q[j],q[j+1],r[j+1]],m(i,j) if callable(m) else m,
                          n(U[i],V[j]) if callable(n) else n,sm)
        return rows
    def tube(self,m,points,r,k=5):
        points=list(map(Vector,points))
        frames=[]
        for i,p in enumerate(points):
            d=(points[min(i+1,len(points)-1)]-points[max(i-1,0)]).normalized()
            a=(d.orthogonal() if i==0 else frames[-1][1].cross(d)).normalized()
            frames.append((a,d.cross(a)))
        def rad(i,t):
            return frames[i][0]*cos(t)+frames[i][1]*sin(t)
        self.grid(m,span(0,2*pi,k)[:-1],range(len(points)),lambda t,i:points[i]+r*rad(i,t),loop=True)
    def lathe(self,m,center,axis,rz,count=32,caps=False):
        c=Vector(center)
        axis=axis.normalized()
        a=axis.orthogonal().normalized()
        b=axis.cross(a)
        def pos(t,j):
            r,z=rz[j]
            return c+axis*z+(a*cos(t)+b*sin(t))*r
        rows=self.grid(m,span(0,2*pi,count)[:-1],range(len(rz)),pos,loop=True)
        if caps:
            for j,sign in [(0,-1),(-1,1)]:
                self.face([row[j] for row in rows],m,axis*sign)
    def solid(self,m,pts,offset):
        o=Vector(offset)
        rows=self.grid(m,pts,[0,1],lambda p,v:Vector(p)+o*v,sm=False,loop=True)
        self.face([r[0] for r in rows],m,-o)
        self.face([r[1] for r in rows],m,o)
    def build(self,name,mats,coll,parent,loc=(0,0,0)):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.v,[],self.f)
        index={m:i for i,m in enumerate(dict.fromkeys(self.mat))}
        for m in index:
            mesh.materials.append(mats[m])
        for p,m,sm in zip(mesh.polygons,self.mat,self.smooth):
            p.material_index=index[m]
            p.use_smooth=sm
        mesh.update()
        obj=bpy.data.objects.new(name,mesh)
        coll.objects.link(obj)
        obj.parent=parent
        obj.location=loc
        return obj

axles=(-1.285,1.295)
R=.354
def width(x):
    return profile([(-2.16,.83),(-1.9,.893),(-1.32,.933),(-.32,.882),
                    (.47,.88),(1.29,.927),(1.73,.91),(2.03,.878),(2.22,.809)],x)

def warp(x,t):
    return x- .262*abs(t)**3.6*smooth((x-1.68)/.60)+.169*abs(t)**4*smooth((-x-1.69)/.55)

def height(x):
    return profile([(-2.16,.783),(-2.06,.857),(-1.73,.889),(-1.33,.902),
                    (.12,.85),(.69,.842),(1.39,.80),(1.78,.728),(2.12,.60),(2.22,.526)],x)

def crown(x,t):
    t=abs(t)
    h=.052*exp(-((x-1.38)/.58)**2)+.04*exp(-((x+1.3)/.6)**2)
    return height(x)-.048*t*t-.069*t**12+h*t**3*1.65

def deck(x,t,d=0):
    return Vector((warp(x,t),width(x)*t,crown(x,t)+d))

def belt(x):
    return crown(x,1)
def side(x,z,s,d=0):
    f=clamp((belt(x)-z)/.54)
    radius=math.hypot(min(abs(x-a) for a in axles),max(z-.33,0))
    flare=.025*(1-smooth((radius-R)/.10))*smooth((belt(x)-z)/.078)
    y=width(x)+.014*sin(1.48*pi*f)-.023*f+flare
    return Vector((warp(x,1),s*(y+d),z))

def edge(x):
    return .33+sqrt(max(0,R**2-min(abs(x-a) for a in axles)**2))

def rim(a,t):
    return (a+R*cos(t),.33+R*sin(t))

def shell(p):
    xs=sorted(set([round(x,6) for x in span(-2.16,2.22,62)]+
                  [round(a+R*cos(t),6) for a in axles for t in span(0,pi,18)]))
    ts=[0,.17,.34,.50,.61,.68,.74,.79,.84,.89,.93,.96,.98,1]
    for s in (-1,1):
        p.grid('Acid',xs,ts,lambda x,t:deck(x,s*t),Z)
        p.grid('Acid',xs,[0,.15,.37,.67,1],lambda x,v:side(x,mix(belt(x),edge(x),v),s),s*Y)
        for l,r in [(-2.16,axles[0]-R),(axles[0]+R,axles[1]-R),(axles[1]+R,2.22)]:
            xx=[x for x in xs if l-1e-5<=x<=r+1e-5]
            p.grid('Acid',xx,[.33,.26,.184,.128],lambda x,z:side(x,z,s),s*Y)
        for a in axles:
            arc=[(a+R,.128)]+[rim(a,t) for t in span(0,pi,18)]+[(a-R,.128)]
            def arch(q,j):
                x,z=q
                u,v=(x-a)/R,max(z-.33,0)/R
                r,d=[(.042,.002),(.012,.009),(.0,.006),(-.002,-.018),(-.002,-.265)][j]
                return side(x+r*u,z+r*v,s,d)
            p.grid(lambda i,j:'Acid' if j<3 else 'Tyre',arc,range(5),arch,
                   lambda q,j:s*Y if j<2 else Vector((a-q[0],0,min(0,.33-q[1]))))
            p.grid('Grille',arc,[0,1],lambda q,v:arch(q,4).lerp(Vector((a,s*.59,.125)),v*.998),s*Y)
        skirt=[(.266,.003),(.216,.026),(.167,.055),(.11,.061),(.084,.048),(.086,-.10)]
        p.grid(lambda i,j:['Acid','Edge','Acid','Carbon','Trim'][j],span(-.93,.94,24),skirt,
               lambda x,q:side(x,q[0]+.018*x*x,s,q[1]),lambda x,q:s*Y if q[0]>.11 else -Z)
    outline=[deck(x,1) for x in xs]+[deck(x,-1) for x in reversed(xs)]
    p.solid('Trim',[(q.x,q.y*.74,.105) for q in reversed(outline)],Z*.035)
    for x,sign in [(2.22,1),(-2.16,-1)]:
        levels=[0,.08,.23,.39,.57,.72,.83,.94,1]
        p.grid('Acid',[-t for t in ts[:0:-1]]+ts,levels,
               lambda t,v:bumper(sign,t,mix(crown(x,t),.128,v)),X*sign)
        lip=[(-.008,.163),(.025,.132),(.059,.121),(.068,.086),(.044,.067),(-.07,.07)]
        for s in (-1,1):
            start=1.65 if sign>0 else -1.645
            def lip_side(u,q):
                d,z=q
                dx=mix(start,x,u)
                offset=.039*smooth(u)+(.012+.52*d)*(1-smooth(u))-.035*(d<0)*(1-u)
                return side(dx,z,s,offset)+X*sign*d*smooth(u)
            p.grid(lambda i,j:'Acid' if j<2 else 'Carbon',span(0,1,12),lip,lip_side,
                   lambda t,q:Z if q[1]>.121 else Y*s if q[1]>.086 else -Z)
        p.grid(lambda i,j:'Acid' if j<2 else 'Carbon',span(-1,1,40),lip,
               lambda t,q:bumper(sign,t,q[1],q[0])+Y*t**5*.039,
               lambda t,q:Z if q[1]>.121 else X*sign if q[1]>.086 else -Z)

def bumper(sign,t,z,d=0):
    x=2.22 if sign>0 else -2.16
    f=clamp((crown(x,t)-z)/(crown(x,t)-.128))
    return Vector((warp(x,t)+sign*(d+.034*sin(1.08*pi*f)*(1-t**4)),side(x,z,1).y*t,z))


# Canopy stations: longitudinal centre, corner, half-width and crown height.
canopy=[
 (-1.78,-1.49,.746,.882),(-1.66,-1.405,.73,.941),(-1.40,-1.22,.683,1.065),
 (-1.12,-1.04,.625,1.188),(-.91,-.892,.598,1.259),(-.73,-.731,.588,1.306),
 (-.53,-.547,.581,1.328),(-.33,-.365,.581,1.331),(-.18,-.226,.587,1.325),
 (-.08,-.14,.596,1.309),(.004,-.074,.607,1.287),
 (.15,.029,.63,1.238),(.35,.168,.664,1.139),(.57,.326,.707,1.014),
 (.771,.487,.747,.912),(.926,.621,.78,.825)]
def roof(i,t,d=0):
    a,b,w,h=canopy[i]
    drop=min(.076,max(.016,h-crown(b,w/width(b))+.012))
    return Vector((mix(a,b,t*t),w*t,h-drop*(.42*t*t+.58*t**8)+d))
def window(i,v,s,d=0):
    upper=roof(i,s)
    x=upper.x
    w=profile([(-1.5,.786),(-.89,.824),(-.14,.808),(.62,.785)],x)
    lower=deck(x,s*w/width(x),-.006)
    return upper.lerp(lower,v)+Y*s*(.029*sin(pi*v)+d)

def cabin(p):
    for s in (-1,1):
        p.grid(lambda i,j:'Acid' if 5<=i<10 or j>=8 else 'Glass',
               range(16),[0,.21,.42,.6,.737,.83,.908,.95,.975,1],
               lambda i,t:roof(i,t*s),Z)
        p.grid('Acid',range(16),span(0,1,7),lambda i,v:window(i,v,s),s*Y)
        # Window trim, B pillar and inset side glass
        for mat,d,margin in [('Trim',.007,0),('Glass',.011,.036)]:
            upper=[.81,.50,.29,.135,.066,.048,.045,.045,.047,.049,.067,.11,.21,.55]
            lower=[.84,.85,.86,.88,.895,.90,.905,.91,.915,.919,.921,.92,.905,.855]
            def pane(i,v):
                return window(i,mix(upper[i-1]+margin,lower[i-1]-margin,v),s,d)
            p.grid(lambda i,j:'Trim' if i==4 else mat,range(1,15),span(0,1,7),pane,s*Y)
            if mat=='Trim':
                p.tube('Trim',[pane(i,1) for i in range(1,15)],.009)
        for i in (0,5,10,15):
            p.tube('Trim',[roof(i,t*s,.002) for t in span(0,.977,16)],.008)
        for a,b in [(0,6),(10,16)]:
            p.tube('Trim',[roof(i,.977*s,.003) for i in range(a,b)],.007)
        # Door shuts and flush handle
        door=[(-.88,.842),(-.843,.796),(-.81,.68),(-.796,.455),(-.756,.302),
              (-.717,.277),(-.625,.268),(-.35,.265),(0,.265),(.35,.265),(.57,.268),(.71,.271),(.756,.287),(.771,.39),
              (.774,.65),(.758,.751),(.688,.793),(.587,.819)]
        p.tube('Trim',[side(x,min(z,belt(x)),s,.012) for x,z in door],.0055)
        for x,end in [(-.88,.899),(.587,.908)]:
            p.tube('Trim',[deck(x,s*t,.005) for t in span(1,end,6)],.0045)
        p.tube('Trim',[side(x,.708,s,.008) for x in span(-.709,-.547,4)],.017,8)
        p.tube('Carbon',[side(x,.714,s,.014) for x in span(-.694,-.552,4)],.014,8)
        # Mirror with a separate rear-facing reflector
        p.tube('Trim',[(.439,.782*s,.84),(.438,.818*s,.879),(.405,.927*s,.927)],.038,8)
        def mirror(t,q):
            u,v=q
            return (.373+u,.978*s+v*.112*cos(t),.947+v*.054*sin(t)+.008*cos(t)*s)
        rows=p.grid('Carbon',span(0,2*pi,16)[:-1],[(-.061,.875),(-.046,1),(.009,.948),(.055,.661),(.078,.08)],mirror,loop=True)
        for j,mat,normal in [(0,'Lens',-X),(-1,'Carbon',X)]:
            p.face([r[j] for r in rows],mat,normal)

    # Windshield wipers rest just above the lower screen seal.
    def glass(t,v):
        return roof(15,t).lerp(roof(14,t),v)+Z*.014
    for a,b in [(-.922,-.121),(-.071,.81)]:
        p.tube('Trim',[glass(mix(a,b,t),.37+.12*t) for t in span(0,1,14)],.011,6)
        p.tube('Carbon',[glass(a+.07,.018),glass(a+.156,.158)+Z*.014,glass(a+.438,.448)+Z*.007],.012,6)
    # Roof intake with a black inlet and rolled lip
    sections=[(-.675,.113,.001),(-.58,.154,.027),(-.438,.184,.062),(-.336,.194,.074),(-.30,.189,.067)]
    def scoop(q,t):
        x,w,h=q
        return Vector((x,w*t,1.319+h*(1-.18*t*t-.82*t**8)))
    p.grid('Acid',sections,span(-1,1,16),scoop,Z)
    p.grid('Ruby',span(-.195,.195,6),[0,1],lambda t,v:scoop(sections[-3],t).lerp(scoop(sections[-2],t),v)+Z*.003,Z)
    p.grid('Grille',span(-.884,.884,15),[0,1],
           lambda t,v:scoop(sections[-1],t).lerp(Vector((-.301,.189*t,1.325)),v*.935)-Z*.006,X)
    p.tube('Carbon',[scoop(sections[-1],t)-Z*.006 for t in span(-.884,.884,15)],.005)

def bez(ctrl,t):
    pts=[Vector(a) for a in ctrl]
    while len(pts)>1:
        pts=[a.lerp(b,t) for a,b in zip(pts,pts[1:])]
    return pts[0]

def stripe(p,m,fn,a,b,d,count=20,sub=2):
    p.grid(m,span(0,1,count),span(0,1,sub),
           lambda t,v:fn(*bez(a,t).lerp(bez(b,t),v),d),fn.normal)

def mapped(n,func):
    func.normal=n
    return func

def hood(p):
    def w(x):
        return profile([(.737,.764),(1.04,.738),(1.6,.621),(1.95,.482),(2.14,.406)],x)
    for s in (-1,1):
        def panel(u,t,d=0):
            x=mix(.937-.234*t*t,2.127+.025*t*t,u)
            return deck(x,t*w(x)*s,.007+d)
        p.grid('Carbon',span(0,1,18),span(0,1,9),panel,Z)
        p.tube('Trim',[panel(u,1) for u in span(0,1,24)],.006)
        p.tube('Trim',[panel(1,t) for t in span(0,1,12)],.005)
        p.tube('Steel',[panel(u,.92,.0015) for u in span(.08,.734,13)],.0027)
        # Paired swept white crests on the bonnet
        fn=mapped(Z,lambda x,y,d:deck(x,y*s/width(x),d))
        stripe(p,'Ice',fn,[(1.963,.035),(1.34,.056),(1.16,.518),(1.127,.116)],
               [(1.908,.092),(1.458,.12),(1.128,.585),(1.127,.116)],.014)
        stripe(p,'Ice',fn,[(1.19,.281),(1.004,.235),(1.12,.025),(1.392,.075)],
               [(1.19,.281),(1.074,.203),(1.23,.093),(1.392,.075)],.014)
        stripe(p,'Ice',fn,[(1.39,.075),(1.583,.079),(1.595,.182),(1.796,.048)],
               [(1.39,.075),(1.543,.012),(1.623,.119),(1.796,.048)],.014)
        stripe(p,'Ice',fn,[(1.403,.341),(1.519,.33),(1.662,.327),(1.84,.175)],
               [(1.403,.341),(1.54,.386),(1.656,.39),(1.84,.175)],.014)
        stripe(p,'Ice',fn,[(1.575,.289),(1.641,.244),(1.634,.166)],
               [(1.733,.241),(1.675,.242),(1.634,.166)],.014,8)
        stripe(p,'Ice',fn,[(1.88,.117),(1.955,.11),(1.997,.15)],
               [(1.88,.055),(1.955,.106),(1.997,.15)],.014,8)


def wheel(p):
    def ring(mat,rz,k=40,caps=False):
        p.lathe(mat,(0,0,0),Y,rz,k,caps)
    ring('Tyre',[(.239,-.104),(.278,-.113),(.31,-.106),(.325,-.087),
                 (.33,-.073),(.33,.073),(.325,.087),(.31,.106),(.279,.113),(.239,.104)],48)
    for r in [.264,.301]:
        ring('Grille',[(r+.002,.11),(r,.114),(r-.002,.111)])
    ring('Steel',[(.238,-.104),(.238,.095),(.21,.093),(.21,-.104)],40)
    ring('Alloy',[(.251,.077),(.254,.102),(.248,.115),(.228,.115),(.218,.107),(.216,.048)],48)
    ring('Chrome',[(.252,.111),(.248,.117),(.241,.117),(.237,.114)],48)
    ring('Steel',[(.186,.0),(.186,.021)],36,True)
    ring('Alloy',[(.182,.022),(.096,.022)])
    ring('Trim',[(.096,.024),(.087,.029),(.043,.029)])
    ring('Alloy',[(.061,.021),(.075,.072),(.067,.098),(.051,.105),(.037,.101)],32,True)
    ring('Grille',[(.039,.094),(.039,.109),(.034,.112)],24,True)
    ring('Edge',[(.027,.113),(.027,.116)],20,True)
    ring('Carbon',[(.017,.117),(.015,.118)],16,True)
    # Seven concave, chamfered spokes
    for t in span(0,2*pi,7)[:-1]:
        a=Vector((cos(t),0,sin(t)))
        b=a.cross(Y)
        def spoke(q,h):
            r,w,z,shift=q
            u,v=h
            return a*r+Y*(z+v)+b*(u*w+shift)
        cross=[(-1,-.04),(-1,-.008),(-.78,0),(.78,0),(1,-.008),(1,-.04),(-1,-.04)]
        p.grid(lambda i,j:'Steel' if j in (0,4,5) else 'Alloy',
               [(.05,.028,.097,0),(.09,.031,.103,.006),(.171,.021,.113,.009),
                (.203,.023,.112,.012),(.229,.036,.096,.017)],cross,spoke,sm=False)
    for t in span(0,2*pi,5)[:-1]:
        a=Vector((cos(t),0,sin(t)))
        p.lathe('Trim',a*.052,Y,[(.012,.094),(.011,.108)],8,True)
        p.lathe('Chrome',a*.052,Y,[(.007,.109),(.007,.114)],6,True)
    for t in span(0,2*pi,18)[:-1]:
        a=Vector((cos(t),0,sin(t)))
        ids=list(range(len(p.v),len(p.v)+5))
        p.v.extend(a*.155+Y*.023+Vector((cos(u),0,sin(u)))*.004 for u in span(0,2*pi,5)[:-1])
        p.face(ids,'Trim',Y)

def calipers(p):
    for x in axles:
        for s in (-1,1):
            c=Vector((x,.826*s,.33))
            section=[(-.12,-.075),(-.17,-.063),(-.186,0),(-.166,.079),(-.128,.084),(-.109,0)]
            p.solid('Ruby',[c+u*X+v*Z for u,v in section[::s]],s*Y*.026)

def badge(p,fn,x,y,r):
    for k in (0,1,2):
        a=k*2*pi/3
        def at(u,v):
            return fn(x+r*(u*cos(a)-v*sin(a)),y+r*(u*sin(a)+v*cos(a)))
        p.face(range(len(p.v),len(p.v)+4),'Ruby')
        p.v.extend([at(.035,0),at(.37,.2),at(.715,0),at(.37,-.2)])

def rounded(t):
    return math.copysign(abs(t)**.56,t)

def lights(p):
    for s in (-1,1):
        def lamp(u,v,d=0):
            t=.405+u*.558
            top=2.034-.285*u-.081*sin(pi*u)
            base=2.156-.077*u-.151*u**5
            edge=.065*(abs(2*u-1)**10)
            x=mix(top+edge,base-edge,v)
            return deck(x,t*s,d+.009)
        for mat,l,r,a,b,d in [('Trim',0,1,0,1,0),('Lens',.023,.962,.072,.907,.003),
                                ('Carbon',.047,.894,.119,.663,.006),('Amber',.901,.944,.143,.78,.008)]:
            p.grid(mat,span(l,r,16),span(a,b,3),lambda u,v:lamp(u,v,d),Z)
        for c,r in [(.215,.126),(.507,.123),(.748,.089)]:
            for d,sc,m in [(.011,1,'Chrome'),(.014,.82,'Lens'),(.017,.56,'Glass'),(.021,.372,'LED')]:
                p.grid(m,span(0,pi*2,12)[:-1],[.01,1],
                       lambda t,v:lamp(c+r*sc*rounded(cos(t))*v,.416+.235*sc*rounded(sin(t))*v,d),Z,loop=True)
        for d,r,m in [(.012,.012,'Steel'),(.02,.006,'LED')]:
            p.tube(m,[lamp(t,.792-.23*t**5,d) for t in span(.08,.917,16)],r)
        p.tube('Trim',[lamp(u,1) for u in span(0,1,24)],.006)
        p.tube('Edge',[deck(2.116-.105*t,s*t,.005) for t in span(.802,1,10)],.004)
        p.tube('Trim',[side(x,.414+.015*math.cos(10*x),s,.005) for x in span(1.664,2.218,14)],.0035)
        p.tube('Edge',[bumper(1,t*s,.407+.01*t,.006) for t in span(.58,1,11)],.0045)
        # Recessed rear lamp band
        def tail(u,v,d=0):
            return bumper(-1,u*s,.564+.026*u*u+v*(.156-.045*u**4),d)
        for m,l,r,a,b,d in [('Trim',0,.991,-.07,1.08,.009),('Ruby',0,.974,0,1,.014),
                             ('Brake',.397,.924,.17,.34,.02),('Brake',.365,.951,.65,.82,.02),
                             ('Ice',.275,.372,.16,.41,.023)]:
            p.grid(m,span(l,r,20),[a,mix(a,b,.5),b],lambda t,v:tail(t,v,d),-X)
    badge(p,lambda a,b:deck(a,b,.012),2.173,0,.064)

def fascia(p):
    # Curved apertures, painted surrounds, grille shadows and bright intercooler fins.
    for sign in [1,-1]:
        def opening(c,w,z,h,slant):
            def face(u,v,d=0):
                return bumper(sign,c+w*u*(1+slant*v-.055*v**8),z+h*v*(1-.23*u**10),d)
            p.grid('Trim',span(-1,1,20),span(-1,1,4),lambda t,v:face(t,v,.008),X*sign)
            p.grid('Grille',span(-.96,.96,20),span(-.89,.89,4),lambda t,v:face(t,v,.012),X*sign)
            p.tube('Edge',[face(t,-1,.012) for t in span(-1,1,24)],.008)
            return face
        if sign>0:
            center=opening(0,.499,.283,.094,.035)
            for k in span(-.659,.613,6):
                p.tube('Steel',[center(u,k,.017) for u in span(-.91,.91,12)],.004,4)
            for k in (-.99,.905):
                p.tube('Carbon',[center(u,k,.021) for u in span(-1,1,18)],.009,6)
            for s in (-1,1):
                vent=opening(.694*s,.122,.277,.081,.087)
                for k in [-.45,0,.45]:
                    p.tube('Carbon',[vent(u,k,.018) for u in span(-.86,.86,6)],.008)
        else:
            opening(0,.321,.428,.103,0)
            p.grid('Ice',span(-.235,.235,8),[.369,.487],lambda t,z:bumper(-1,t,z,.022),-X)
            p.grid('Cobalt',[-.235,-.206],[.369,.487],lambda t,z:bumper(-1,t,z,.027),-X)
            p.grid('Carbon',span(-.93,.93,32),span(0,1,5),lambda u,v:bumper(-1,u,.095+(.22-.115*u**2)*v,.013),-X)
            for t in (-.49,-.25,0,.25,.49):
                p.solid('Trim',[(-2.01,t,.075),(-2.205,t,.075),(-2.204,t,.21),(-2.01,t,.175)],Y*.016)
            for t in (-.583,.583):
                p.lathe('Chrome',(-2.145,t,.19),-X,[(.074,-.07),(.074,.042),(.069,.052),(.062,.052),(.062,0)],28)
                p.lathe('Grille',(-2.145,t,.19),-X,[(.062,.026),(.062,.034)],24,True)

def wing(p):
    for s in [-1,1]:
        p.solid('Carbon',[(-2.025,.61*s,.808),(-1.832,.61*s,.828),(-1.945,.61*s,1.136),
                           (-2.044,.61*s,1.125),(-1.966,.61*s,.993)],Y*.028)
        p.solid('Carbon',[(-2.186,.919*s,1.048),(-1.924,.919*s,1.067),(-1.853,.919*s,1.115),
                         (-1.89,.919*s,1.154),(-2.186,.919*s,1.177)],Y*s*.017)
    cross=[(-2.181,1.164),(-2.149,1.163),(-2.019,1.136),(-1.916,1.135),(-1.887,1.125),
           (-1.899,1.108),(-1.96,1.099),(-2.039,1.105),(-2.179,1.144),(-2.181,1.164)]
    p.grid(lambda i,j:'Acid' if j==2 else 'Carbon',span(-.932,.932,16),cross,
           lambda y,q:(q[0]-.028*y*y,y,q[1]-.018*(1-y*y)),
           lambda y,q:Z if q[1]>=1.125 else -Z)


def create(scene):
    coll=bpy.data.collections.new("Vetra GT")
    scene.collection.children.link(coll)
    root=bpy.data.objects.new("Vetra_GT",None)
    root.empty_display_size=.18
    coll.objects.link(root)
    mats=palette()
    for name,builders in [('Body',[shell,cabin,hood,calipers]),('Aero',[fascia,wing]),('Lights',[lights]),('Livery',[livery])]:
        p=Part()
        for builder in builders:
            builder(p)
        p.build(name,mats,coll,root)
    p=Part()
    wheel(p)
    left=p.build("Wheel_FL",mats,coll,root,(axles[1],.801,.33))
    for name,x,s in [('FR',axles[1],-1),('RL',axles[0],1),('RR',axles[0],-1)]:
        obj=left.copy()
        coll.objects.link(obj)
        obj.name='Wheel_'+name
        obj.location=(x,.801*s,.33)
        obj.rotation_euler.z=pi if s<0 else 0
    return root

class VETRA_OT_create(bpy.types.Operator):
    bl_idname="mesh.add_vetra"
    bl_label="Vetra GT"
    bl_options={'REGISTER','UNDO'}
    def execute(self,context):
        root=create(context.scene)
        root.location=context.scene.cursor.location
        bpy.ops.object.select_all(action='DESELECT')
        root.select_set(True)
        context.view_layer.objects.active=root
        return {'FINISHED'}

def menu(self,context):
    self.layout.operator(VETRA_OT_create.bl_idname,icon='AUTO')

def register():
    bpy.utils.register_class(VETRA_OT_create)
    bpy.types.VIEW3D_MT_mesh_add.append(menu)

def unregister():
    bpy.types.VIEW3D_MT_mesh_add.remove(menu)
    bpy.utils.unregister_class(VETRA_OT_create)




# Polygon signwriting stays crisp at close range and needs no texture files.
glyph={
 'B':[[(.08,0),(.08,1),(.78,1),(.94,.88),(.94,.63),(.76,.52),(.08,.52)],[(.76,.52),(.94,.36),(.94,.13),(.81,0),(.08,0)]],
 'D':[[(.07,0),(.07,1),(.7,1),(.95,.74),(.95,.22),(.7,0),(.07,0)]],
 'A':[[(0,0),(.46,1),(.72,1),(1,0)],[(.19,.41),(.83,.41)]],
 'E':[[(1,0),(.08,0),(.08,1),(1,1)],[(.08,.51),(.77,.51)]],
 'G':[[(.94,.76),(.8,1),(.22,1),(.06,.84),(.06,.18),(.22,0),(.95,0),(.95,.49),(.51,.49)]],
 'I':[[(.5,0),(.5,1)]],
 'K':[[(.08,0),(.08,1)],[(1,1),(.08,.38)],[(.46,.63),(1,0)]],
 'L':[[(.1,1),(.1,0),(1,0)]],
 'N':[[(.09,0),(.09,1),(.91,0),(.91,1)]],
 'O':[[(.25,0),(.07,.17),(.07,.83),(.25,1),(.75,1),(.93,.83),(.93,.17),(.75,0),(.25,0)]],
 'R':[[(.09,0),(.09,1),(.82,1),(.94,.89),(.94,.62),(.82,.47),(.09,.47)],[(.5,.47),(.99,0)]],
 'S':[[(.98,.97),(.2,.97),(.06,.85),(.06,.64),(.18,.52),(.82,.47),(.94,.34),(.94,.14),(.8,.02),(.02,.02)]],
 'T':[[(0,1),(1,1)],[(.5,1),(.5,0)]],
 'U':[[(.07,1),(.07,.18),(.24,0),(.76,0),(.93,.18),(.93,1)]],
 'V':[[(0,1),(.42,0),(.58,0),(1,1)]],
 'X':[[(0,1),(1,0)],[(0,0),(1,1)]],
 '0':[[(.2,0),(.07,.18),(.07,.82),(.2,1),(.8,1),(.93,.82),(.93,.18),(.8,0),(.2,0)]],
 '7':[[(0,1),(1,1),(.36,0)]]}

def label(p,mat,text,fn,n,bold=.105,italic=.19):
    for i,c in enumerate(text):
        for path in glyph.get(c,[]):
            for start,end in zip(path,path[1:]):
                vec=(Vector(end)-Vector(start)).normalized()
                pts=[]
                for pt,u,v in [(start,-1,-1),(end,1,-1),(end,1,1),(start,-1,1)]:
                    a,b=Vector(pt)+bold*(vec*u*.77+Vector((-vec.y,vec.x))*v)
                    pts.append(fn((i*1.41+a+italic*b)/(len(text)*1.41-.33),b))
                p.v.extend(pts)
                p.face(range(len(p.v)-4,len(p.v)),mat,n)

def livery(p):
    for s in (-1,1):
        fn=mapped(Y*s,lambda x,z,d:side(x,z,s,d))
        def sweep(m,a,b,d,count=24):
            stripe(p,m,fn,a,b,d,count,2 if count>10 else 1)
        # The blue field rolls over the wheel opening and narrows into the door.
        top=[(-2.01,.555),(-1.72,.808),(-1.38,.789),(-.98,.711),(-.55,.667),
             (-.08,.625),(.34,.548),(.654,.414)]
        bottom=[(-2.01,.555),(-1.79,.396),(-1.61,.425),(-1.21,.54),(-.92,.351),
                (-.48,.402),(-.22,.433),(.15,.43),(.654,.414)]
        stops=sorted(set(span(-2.01,.654,56)+[axles[0]+R*cos(t) for t in span(0,pi,18)]))
        def field(x,v):
            low=max(edge(x)+.013,profile(bottom,x))
            high=profile(top,x)
            return side(x,mix(low,high,v),s,.012)
        p.grid('Cobalt',stops,span(0,1,4),field,Y*s)
        for v in [0,1]:
            p.tube('Trim',[field(x,v)+s*.002*Y for x in stops],.005)
        # White arrow with a rounded tip and double ink edge
        for mat,d,a,b in [
            ('Trim',.017,[(-1.305,.776),(-.63,.65),(.207,.783),(.837,.46),(.882,.417)],
                        [(-1.305,.776),(-.644,.537),(-.176,.763),(.564,.268),(.882,.417)]),
            ('Ice',.021,[(-1.105,.73),(-.55,.645),(.206,.746),(.836,.458),(.861,.417)],
                       [(-1.105,.73),(-.53,.572),(-.13,.718),(.591,.302),(.861,.417)])]:
            sweep(mat,a,b,d,36)
        sweep('Trim',[(-.963,.359),(-.67,.422),(-.367,.451),(-.215,.39),(.509,.276)],
              [(-.963,.359),(-.55,.242),(-.199,.285),(.135,.281),(.509,.276)],.017)
        sweep('Ice',[(-.92,.357),(-.576,.429),(-.39,.402),(-.208,.369),(.296,.288)],
              [(-.92,.357),(-.64,.286),(-.292,.298),(.215,.284),(.296,.288)],.02)
        sweep('Trim',[(-.48,.423),(-.36,.41),(-.325,.322),(.356,.289)],
              [(-.48,.423),(-.4,.414),(-.335,.292),(.356,.289)],.023)
        sweep('Trim',[(-.675,.708),(-.5,.673),(.241,.737),(.602,.662)],
              [(-.675,.708),(-.47,.65),(.241,.713),(.602,.662)],.012)
        sweep('Trim',[(.44,.644),(.634,.621),(.755,.582)],
              [(.44,.644),(.612,.615),(.755,.582)],.012,10)
        sweep('Trim',[(.251,.576),(.535,.535),(.714,.423)],
              [(.251,.576),(.61,.491),(.714,.423)],.025,10)
        sweep('Trim',[(-.137,.365),(.089,.33),(.55,.325)],
              [(-.137,.365),(.118,.308),(.55,.325)],.023,12)
        # Short tapered brush strokes echo the broken edges of the vinyl.
        for x,z,w,h in [(-1.91,.735,.15,-.068),(-1.815,.73,.11,-.048),
                        (-1.79,.775,.135,-.104),(-1.5,.779,.22,-.064),
                        (-1.28,.741,.191,-.052),(-1.01,.721,.107,-.049),
                        (-.763,.685,.18,-.045),(-.32,.427,.124,-.03),
                        (.63,.49,.108,-.075),(.706,.427,.053,-.04),(.826,.361,.048,.045),
                        (.89,.54,.054,.084),(1.535,.638,.086,-.113)]:
            sweep('Trim',[(x,z),(x+w*.59,z+h*.76),(x+w,z+h)],
                [(x,z),(x+w*.34,z+h*.73),(x+w,z+h)],.026,5)
        if s==1:
            p.tube('Trim',[side(-1.765+.084*cos(t),.572+.08*sin(t),s,.019) for t in span(0,2*pi,16)],.004)
        def letters(text,color,x,z,w,h,d):
            label(p,color,text,lambda u,v:side(x+s*(.5-u)*w,z+v*h,s,d),s*Y)
        letters('VBLVD','Ruby',1.852,.318,.278,.047,.01)
        letters('VORTEX','Ruby',1.852,.391,.263,.024,.01)
        letters('VETRA','Ruby',-.638,.211,.283,.031,.045)
        for x in [-.76,.61]:
            letters('VORTEX','Ruby',x,.138,.25,.026,.067)
        p.tube('Trim',[side(x,.19+.012*x*x,s,.058) for x in span(-.91,.92,25)],.005)
        # Two swept blue strokes across the roof above the side glass
        def arc(u,t,d):
            i=int(u)
            return roof(i,t*s,d).lerp(roof(i+1,t*s,d),u-i)
        for c,d,b in [('Ice',.005,.0),('Cobalt',.009,.044)]:
            p.grid(c,span(5,9.43,18),span(0,1,4),
               lambda u,v:arc(u,mix(.635+.27*((u-5)/4.43)+b*(9.43-u)/4.43,.918,v),d),Z)
        p.grid('Cobalt',span(5,8,12),[0,1],
               lambda u,v:arc(u,.534+.103*(u-5)+v*.069*(8-u)/3,.01),Z)
        # Fender graphics sit on the sloping shoulder above the front tyre.
        label(p,'Trim','TERADA TIRES',
              lambda u,v:deck(1.19+s*(.5-u)*.66,s*(.997-.074*v),.012),Z+Y*s,bold=.136)
        f=mapped(Z,lambda x,t,d:deck(x,t*s,d))
        stripe(p,'Trim',f,[(1.51,.907),(1.618,.875),(1.81,.881)],
               [(1.51,.907),(1.606,.925),(1.81,.881)],.007,9)
        stripe(p,'Trim',f,[(1.624,.939),(1.678,.912),(1.774,.91)],
               [(1.624,.939),(1.712,.943),(1.774,.91)],.007,9)
    label(p,'Trim','VETRA 07',lambda u,v:bumper(-1,.197-u*.36,.392+v*.071,.03),-X,italic=.05)
    label(p,'Ice','VETRA',lambda u,v:bumper(-1,.204-u*.408,.614+v*.046,.028),-X)
    label(p,'Ruby','VORTEX',lambda u,v:bumper(1,-.215+u*.43,.409+.039*v,.009),X)


if __name__=="__main__":
    register()
    bpy.ops.mesh.add_vetra()
