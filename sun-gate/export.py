"""Create a binary glTF art department copy of the world or cast."""
import json
import struct
import sys
import numpy as np

doc = dict(asset={"version": "2.0", "generator": "The Sun Gate / model shop"},
           bufferViews=[], accessors=[], meshes=[], nodes=[], materials=[])
blob = bytearray()
inks = ["Ivory", "Limestone", "Ash", "Scarlet", "Oxblood", "Gold", "Bronze",
        "Steel", "Iron black", "Cedar", "Skin", "Linen", "Deep sea", "Light"]
colours = ["fff2cd", "e5d2ac", "999481", "d83c26", "8e201a", "f1b45a", "b2773d",
           "c1bda9", "332e29", "73442e", "c28661", "f5dca5", "415559", "ffea95"]
for i, (name, colour) in enumerate(zip(inks, colours)):
    tint = (np.array(list(bytes.fromhex(colour))) / 255.0) ** 2.2
    metal = i in [5, 6, 7]
    doc["materials"].append(dict(name=name, doubleSided=True,
         pbrMetallicRoughness=dict(baseColorFactor=tint.tolist() + [1],
                                  metallicFactor=.72 if metal else 0,
                                  roughnessFactor=.32 if metal else .76)))

def buffer(arr, verts):
    view = len(doc["bufferViews"])
    doc["bufferViews"].append(dict(buffer=0, byteOffset=len(blob),
                          byteLength=arr.nbytes, target=34962 if verts else 34963))
    e = dict(bufferView=view, componentType=5126 if verts else 5125,
             count=len(arr), type="VEC3" if verts else "SCALAR")
    if verts:
        e.update(min=arr.min(axis=0).tolist(), max=arr.max(axis=0).tolist())
    doc["accessors"].append(e)
    blob.extend(arr.tobytes())
    return len(doc["accessors"]) - 1

f = sys.stdin.buffer
for line in iter(f.readline, b""):
    name = line.decode().rstrip()
    data = np.frombuffer(f.read(int(f.readline()) * 40),
                         dtype=[("p","<f4",(3,3)),("ink","<i4")])
    prim = []
    for mat in np.unique(data["ink"]):
        triangles = data["p"][data["ink"] == mat]
        v = np.cross(triangles[:,1] - triangles[:,0], triangles[:,2] - triangles[:,0])
        good = np.sum(v**2,axis=1) > 1e-22
        pts = triangles[good].reshape(-1,3)
        if len(pts) == 0:
            continue
        assert np.isfinite(pts).all()
        pos, idx = np.unique(pts, axis=0, return_inverse=True)
        prim.append(dict(attributes={"POSITION":buffer(pos,True)},
                         indices=buffer(idx.reshape(-1).astype("<u4"),False),material=int(mat)))
    doc["nodes"].append(dict(name=name,mesh=len(doc["meshes"])))
    doc["meshes"].append(dict(name=name,primitives=prim))

def camera(name, eye, target, focal):
    e = np.array(eye,dtype=float)
    z = e - np.array(target)
    z /= np.linalg.norm(z)
    x = np.cross([0,1,0],z)
    x /= np.linalg.norm(x)
    transform = np.eye(4)
    transform[:3,:3] = [x,np.cross(z,x),z]
    transform[3,:3] = e
    cameras = doc.setdefault("cameras",[])
    doc["nodes"].append(dict(name=name,camera=len(cameras),matrix=transform.flatten().tolist()))
    settings=dict(aspectRatio=2.0,yfov=2*np.arctan(9/focal),znear=.05,zfar=6000)
    cameras.append(dict(name=name,type="perspective",perspective=settings))
if len(doc["meshes"]) > 9:
    camera("Over the valley",[-305,240,359],[140,15,-45],26)
    camera("West quay",[-112,10,37],[19,18,-9],27)
    camera("The guardian",[-56,7,4],[-23,27,-22],23)
else:
    camera("Portrait",[.87,1.52,3.5],[.83,1.73,0],75)
    camera("Cast",[.5,1.64,8.48],[.5,1.18,0],39)
doc.update(scene=0,scenes=[dict(nodes=list(range(len(doc["nodes"]))))],
           buffers=[dict(byteLength=len(blob))])
header = json.dumps(doc,separators=(",",":"),allow_nan=False).encode()
header += b" " * (-len(header)%4)
with open(sys.argv[1],"wb") as out:
    out.write(struct.pack("<4sIII4s",b"glTF",2,28+len(header)+len(blob),len(header),b"JSON"))
    out.write(header)
    out.write(struct.pack("<I4s",len(blob),b"BIN\0"))
    out.write(blob)
