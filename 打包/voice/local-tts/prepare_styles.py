"""Fit two small rank-4 deltas to Kokoro's frozen length-dependent speaker tables.
No recordings or neural acoustic model weights are trained. Offline, no downloads.
"""
from pathlib import Path
import hashlib,json,onnx,torch
import numpy as np
from torch import nn
base=Path(__file__).resolve().parents[2]/'work/voice15'
src=base/'kokoro-int8-multi-lang-v1_1'
dest=base/'profiles'
dest.mkdir(exist_ok=True)
torch.manual_seed(1103)
torch.set_num_threads(2)
voices=src/'voices.bin'
original=np.fromfile(voices,dtype='<f4').reshape(103,510,256)
id_hash=hashlib.sha256(voices.read_bytes()).hexdigest()
merged=original.copy()

class SpeakerTable(nn.Module):
    def __init__(self,sid,rank):
        super().__init__()
        self.register_buffer('W',torch.tensor(original[sid]))
        self.A=nn.Parameter(torch.randn(510,rank)*.02)
        self.B=nn.Parameter(torch.zeros(rank,256))
    def forward(self):
        return self.W+self.A@self.B

for role,sid,pair,ratio in [('jack',60,68,.22),('zhou',34,26,.18)]:
    # Retain the prosody channels. Pull the decoder's timbre channels towards
    # a common centre for the range of short lines in this game's script.
    table=SpeakerTable(sid,4)
    w=table.W
    target=w.lerp(torch.tensor(original[pair]),ratio)
    target[:,:128]=target[:,:128].lerp(target[10:80,:128].mean(0),.63)
    opt=torch.optim.Adam(table.parameters(),lr=.012)
    for step in range(480):
        error=(table()-target).square()
        loss=error.mean()+2*error[:128].mean()
        opt.zero_grad()
        loss.backward()
        opt.step()
    f=dest/(role+'.npz')
    np.savez(f,sid=sid,source=id_hash,A=table.A.detach().numpy(),B=table.B.detach().numpy(),secondary=pair,mix=ratio)
    with np.load(f,allow_pickle=False) as params:
        assert str(params['source'])==id_hash
        merged[sid]=original[sid]+params['A']@params['B']
    print(role,'style spread',original[sid,:128,:128].std(0).mean(),merged[sid,:128,:128].std(0).mean(),'loss',loss.item())
merged.tofile(dest/'voices.bin')
m=onnx.load(src/'model.int8.onnx')
for n in m.graph.node:
    if n.op_type in ('RandomUniformLike','RandomNormalLike'):
        n.attribute.append(onnx.helper.make_attribute('seed',1357.0 if n.op_type=='RandomNormalLike' else 913.0))
import onnxruntime as ort
ort.InferenceSession(m.SerializeToString(),providers=["CPUExecutionProvider"])
onnx.save(m,dest/'seeded.onnx')
