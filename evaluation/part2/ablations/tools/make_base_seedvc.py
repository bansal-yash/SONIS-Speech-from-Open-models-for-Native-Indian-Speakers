"""Build the 'base Seed-VC' checkpoint for the ablation arms: the RELEASED Seed-VC DiT weights
(models/seed-vc/DiT_seed_v2_uvit_whisper_small_wavenet_bigvgan_pruned.pth, untrained by us) stored under the trained
checkpoint's own config (cfg: whisper-small content encoder, same model_params), so the frozen loader
(src/inference/convert.py Converter: st['cfg'], st['net']) reads it unchanged.
Refuses (exit 1) unless every module has the same parameter names and shapes as the trained checkpoint (a strict load).

    <seedvc python> make_base_seedvc.py TRAINED_EMA RELEASED_DIT OUT
"""
import sys

import torch

tr_p, rel_p, out = sys.argv[1:4]
tr = torch.load(tr_p, map_location='cpu')
rel = torch.load(rel_p, map_location='cpu')
print('trained keys:', list(tr), ' released keys:', list(rel))
tnet = tr['net'] if 'net' in tr else tr['ema']
rnet = rel['net']
for m in rnet:                      # Seed-VC's own loader (modules/commons.load_checkpoint) strips a DDP 'module.' prefix
    print(f'released {m}: first keys {list(rnet[m])[:3]}')
    rnet[m] = {(k[7:] if k.startswith('module.') else k): v for k, v in rnet[m].items()}
bad = []
# Non-learned buffers the released Seed-VC inference itself does not load (its loader skips missing / shape-mismatched keys and
# keeps the constructor's values): the position index and the timestep-embedding frequencies. They are taken from the trained
# checkpoint (constants of the architecture; input_pos is checked to be arange). f0_embedder is unused (f0_condition False).
CONST = {('cfm', 'estimator.input_pos'), ('cfm', 'estimator.t_embedder.freqs'), ('cfm', 'estimator.t_embedder2.freqs')}
DROP = {('cfm', 'estimator.f0_embedder.weight')}
ip = tnet['cfm']['estimator.input_pos']
assert torch.equal(ip.long(), torch.arange(len(ip))), 'input_pos is not a plain index'
for m, k in CONST:
    rnet[m][k] = tnet[m][k]
    print(f'constant buffer {m}.{k} {tuple(tnet[m][k].shape)} taken from the trained checkpoint')
for m, k in DROP:
    if rnet[m].pop(k, None) is not None:
        print(f'dropped unused {m}.{k}')
for mod in tnet:
    if mod not in rnet:
        bad.append(f'module {mod} missing in released')
        continue
    a, b = tnet[mod], rnet[mod]
    for k in a:
        if k not in b:
            bad.append(f'{mod}.{k} missing in released')
        elif tuple(a[k].shape) != tuple(b[k].shape):
            bad.append(f'{mod}.{k} shape {tuple(a[k].shape)} vs {tuple(b[k].shape)}')
    for k in b:
        if k not in a:
            bad.append(f'{mod}.{k} extra in released')
print('modules:', list(tnet), 'content:', tr['cfg']['train'].get('content'), 'it_layer:', tr['cfg']['train'].get('it_layer'))
n_same = sum(int(torch.equal(tnet[m][k], rnet[m][k])) for m in tnet for k in tnet[m] if m in rnet and k in rnet[m]
             and tuple(tnet[m][k].shape) == tuple(rnet[m][k].shape))
n_all = sum(len(tnet[m]) for m in tnet)
print(f'tensors identical to the trained checkpoint: {n_same} of {n_all} (frozen parts of the fine-tune)')
if bad:
    print('REFUSED, not a strict load:', *bad[:30], sep='\n  ')
    sys.exit(1)
torch.save({'cfg': tr['cfg'], 'net': {m: rnet[m] for m in tnet}}, out)
print('wrote', out)
