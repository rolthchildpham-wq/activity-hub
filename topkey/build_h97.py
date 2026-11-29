from pathlib import Path
import re

root = Path(__file__).resolve().parent
v = root / 'sports' / 'vnext'
html_path = v / 'index.html'
bundle_path = v / 'h97-vnext.bundle.js'

html = html_path.read_text(encoding='utf-8')
existing_bundle = bundle_path.read_text(encoding='utf-8') if bundle_path.is_file() else ''
manifest = [item.strip() for item in re.findall(r'/\* H97 module ([^*]+) \*/', existing_bundle)]

if manifest:
    if len(manifest) != len(set(manifest)):
        raise SystemExit('H97 manifest contains duplicate module paths')
    parts = []
    for source in manifest:
        relative = Path(source)
        if relative.is_absolute() or '..' in relative.parts:
            raise SystemExit('Unsafe H97 module path: ' + source)
        module_path = v / relative
        if not module_path.is_file():
            raise SystemExit('Missing H97 source module: ' + str(module_path))
        contents = module_path.read_text(encoding='utf-8')
        parts.append(f'/* H97 module {source} */\n{contents}\n;\n')

    if 'h97-vnext.bundle.js' not in html:
        raise SystemExit('VNext HTML no longer references h97-vnext.bundle.js; refusing to emit an unused bundle')

    bundle = '\n'.join(parts)
    bundle_path.write_text(bundle, encoding='utf-8')
    print('rebuilt H97 from manifest:', len(manifest), 'modules,', len(bundle.encode('utf-8')), 'bytes')
else:
    # Legacy bootstrap migration: bundle explicit source script tags once.
    # If the page already uses a dynamic bundle but its manifest is missing,
    # fail closed instead of silently replacing the production bundle with an
    # empty file.
    pattern = re.compile(r'<script src="(\./src/[^"]+\.js|\./upgrade53\.js)(?:\?[^"]*)?"></script>')
    matches = list(pattern.finditer(html))
    selected = [match for match in matches if 'testlab-preboot' not in match.group(1)]
    if not selected:
        raise SystemExit('No H97 manifest or source script tags; refusing to overwrite the production bundle')

    parts = []
    for match in selected:
        source = match.group(1).replace('./', '', 1)
        module_path = v / source
        if not module_path.is_file():
            raise SystemExit('Missing H97 source module: ' + str(module_path))
        contents = module_path.read_text(encoding='utf-8')
        parts.append(f'/* H97 module {source} */\n{contents}\n;\n')

    bundle = '\n'.join(parts)
    bundle_path.write_text(bundle, encoding='utf-8')
    for match in reversed(selected):
        html = html[:match.start()] + html[match.end():]
    if 'h97-vnext.bundle.js' not in html:
        html = html.rsplit('</body>', 1)[0] + '\n<script src="./h97-vnext.bundle.js?v=u122h97-20261108"></script>' + html.rsplit('</body>', 1)[1]
    html_path.write_text(html, encoding='utf-8')
    print('bundled legacy VNext script tags:', len(selected), 'modules,', len(bundle.encode('utf-8')), 'bytes')
