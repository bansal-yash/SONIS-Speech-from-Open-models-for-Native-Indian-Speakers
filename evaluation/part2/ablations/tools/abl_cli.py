"""Part 2 ablation arms: the frozen src.inference.cli, unchanged, with ONE component switched off by patching it at run time
(the frozen code on disk is never edited). Run from the Part 2 folder with PYTHONPATH=<part2>:<this folder>:

    python -m abl_cli --arm ARM [the cli's own arguments: --batch ... --out-dir ... --part J --parts N --system final]

  base_seedvc   the trained Seed-VC (ema-8000) -> the public Seed-VC DiT (the released weights, under the trained run's own
                config: whisper-small content encoder; checkpoint built by make_base_seedvc.py, path in ABL_BASE_SEEDVC)
  no_lora       OmniVoice LoRA adapter and language prompt vectors off: base OmniVoice (load_model(None)); everything else final
  zs_cascade    base_seedvc + no_lora: the same pipeline with no trained weight at all
  no_donor      no donor part: the joined-prompt step raises for every voice, so every item takes the frozen F1 path
                (the same adapter prompted with the processed enrollment alone and its automatic transcript, then the
                alignment and join steps); Seed-VC conversion is skipped (its output would be unused)
  no_chunk      no chunking and no smooth join: the whole text in one OmniVoice generation (MAX_W -> inf), and the chunk
                alignment (align_clip) and the VAD join (postjoin) are identity
Seeds are untouched (seed_for(key) per item, chunk 0 = the item seed).
"""
import sys

ARMS = ('base_seedvc', 'no_lora', 'zs_cascade', 'no_donor', 'no_chunk')


def main():
    argv = sys.argv[1:]
    if '--arm' not in argv:
        raise SystemExit('--arm ARM required: ' + ', '.join(ARMS))
    i = argv.index('--arm')
    arm = argv[i + 1]
    del argv[i:i + 2]
    if arm not in ARMS:
        raise SystemExit(f'unknown arm {arm}: {ARMS}')
    import os
    from include import config as C
    if arm in ('base_seedvc', 'zs_cascade'):
        ck = os.environ['ABL_BASE_SEEDVC']
        for s in C.SYSTEMS.values():
            s['seedvc'] = type(s['seedvc'])(ck)
    if arm in ('no_lora', 'zs_cascade'):
        for s in C.SYSTEMS.values():
            s['omnivoice'] = None                     # synthesize.load_model(None) -> base OmniVoice, no adapter, no prompts
    if arm == 'no_donor':
        import src.inference.convert as CV
        import src.inference.prompt as PR

        def no_conv(jobs, checkpoint, python=None, seed=C.SEED):
            print(f'ABLATION no_donor: {len(jobs)} donor conversions skipped', flush=True)

        def no_prompt(*a, **k):
            raise RuntimeError('ABLATION no_donor: no donor-joined prompt')
        CV.run_conversions = no_conv
        PR.build_joined_prompt = no_prompt
    if arm == 'no_chunk':
        import src.inference.align as AL
        import src.inference.join as JN
        C.MAX_W = float('inf')
        AL.align_clip = lambda x, sr, text, *a, **k: (x, {})
        JN.postjoin = lambda x, sr, text, lang, *a, **k: (x, {})
    print(f'ABLATION arm={arm}: ' + ', '.join(f'{n}: omnivoice={s["omnivoice"]} seedvc={s["seedvc"]}'
                                               for n, s in C.SYSTEMS.items()), flush=True)
    sys.argv = ['src.inference.cli'] + argv
    from src.inference import cli
    cli.main()


if __name__ == '__main__':
    main()
