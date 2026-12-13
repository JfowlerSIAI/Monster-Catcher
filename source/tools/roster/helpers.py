def D(key, names, types, evo, bst, prof, plan, col, home, why, niche, desc, eggs, sig, moves, final, fem=0.5, night=False, catch=None, tutor=None, seed=None, plan3=None, mark=None):
    if len(types) == 1 and len(names) > 1: types = types * len(names)
    assert len(types) == len(names) == len(bst) == len(desc) == len(evo) + 1, key
    return dict(key=key, names=names, types=types, evo=evo, bst=bst, prof=prof, plan=plan, col=col, home=home, why=why, niche=niche, desc=desc,
                eggs=eggs, sig=sig, moves=moves, final=final, fem=fem, night=night, catch=catch, tutor=tutor or [], seed=seed or [], plan3=plan3)
