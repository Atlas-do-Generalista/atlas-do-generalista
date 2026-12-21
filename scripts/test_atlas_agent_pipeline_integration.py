import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

SOURCE = Path(__file__).resolve().parents[1]
TARGET = 'src/components/CustomTitle.astro'
old = 'const formattedDate = date ? "old" : null;\n'
new = 'const formattedDate = date ? "new" : null;\n'
patch = (
    f'diff --git a/{TARGET} b/{TARGET}\n'
    f'--- a/{TARGET}\n'
    f'+++ b/{TARGET}\n'
    '@@ -1 +1 @@\n'
    f'-{old.rstrip()}\n'
    f'+{new.rstrip()}\n'
)

with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp) / 'repo'
    out = Path(tmp) / 'outputs'
    bin_dir = Path(tmp) / 'bin'
    root.mkdir()
    bin_dir.mkdir()
    for rel in ['scripts/atlas_agent_pipeline.py', 'scripts/atlas_discovery_selector.py']:
        dest = root / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(SOURCE / rel, dest)

    role_files = [
        '.qwen/agents/atlas-explorer.md', '.qwen/agents/atlas-developer.md',
        '.qwen/agents/atlas-tester.md', '.qwen/agents/atlas-reviewer.md',
        '.qwen/agents/atlas-security-auditor.md', '.qwen/agents/atlas-medical-auditor.md',
        '.qwen/agents/atlas-documenter.md', '.atlas-autonomous/agents/coordinator.md',
        '.atlas-autonomous/agents/developer.md', '.atlas-autonomous/agents/tester.md',
        '.atlas-autonomous/agents/reviewer.md', '.atlas-autonomous/agents/security-auditor.md',
        '.atlas-autonomous/agents/documenter.md',
    ]
    for role_file in role_files:
        dest = root / role_file
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text('# role card\n')

    settings = root / '.atlas-autonomous/aider.model.settings.yml'
    settings.parent.mkdir(parents=True, exist_ok=True)
    settings.write_text('- name: groq/qwen/qwen3.8-27b\n  extra_params:\n    max_tokens: 700\n')
    source_file = root / TARGET
    source_file.parent.mkdir(parents=True, exist_ok=True)
    source_file.write_text(old)

    schema_file = root / 'src/content.config.ts'
    schema_file.parent.mkdir(parents=True, exist_ok=True)
    schema_file.write_text('date: z.coerce.date().optional()\n')

    discovery = root / '.atlas-autonomous/discovery-allowlist.json'
    discovery.write_text(json.dumps({
        'version': 1, 'max_files': 5,
        'files': [{'path': TARGET, 'category': 'generic_presentation', 'risk': 'low', 'rationale': 'x'}],
    }))
    fix = root / '.atlas-autonomous/auto-fix-allowlist.json'
    fix.write_text(json.dumps({
        'version': 1, 'max_files': 1,
        'files': [{'path': TARGET, 'category': 'generic_presentation', 'risk': 'low', 'rationale': 'x'}],
    }))

    report_dir = Path(tmp) / 'discovery'
    report_dir.mkdir()
    report_file = report_dir / 'report.json'
    report_file.write_text(json.dumps({
        'status': 'finding', 'problem': 'bug', 'files': [TARGET],
        'evidence': 'direct evidence', 'improvement': 'fix', 'risk': 'low', 'validation': 'test it',
    }))
    candidates = report_dir / 'candidates.txt'
    candidates.write_text(TARGET + '\n')
    output_github = Path(tmp) / 'github-output'
    output_github.write_text('')

    fake_aider = bin_dir / 'aider'
    fake_script = """#!/usr/bin/env python3
import json, os, sys
from pathlib import Path
args = sys.argv[1:]
assert '--chat-mode' in args and args[args.index('--chat-mode') + 1] == 'ask'
assert '--file' not in args and '--yes' not in args
assert 'GITHUB_TOKEN' not in os.environ and 'GH_TOKEN' not in os.environ and 'ACTIONS_RUNTIME_TOKEN' not in os.environ
assert 'GROQ_API_KEY' in os.environ
config_path = Path(args[args.index('--config') + 1])
assert config_path.read_text().strip() == '{}'
read_paths = [args[i + 1] for i, value in enumerate(args[:-1]) if value == '--read']
prompt = Path(args[args.index('--message-file') + 1]).read_text()
if 'atlas-explorer' in prompt:
    assert any(Path(path).name == 'content.config.ts' for path in read_paths)
    data = {'verdict':'confirmed','risk':'low','root_cause':'direct cause','evidence':'line evidence','affected_files':['src/components/CustomTitle.astro'],'acceptance_criteria':['format remains stable']}
elif 'atlas-developer' in prompt:
    patch = PATCH_PLACEHOLDER
    data = {'status':'proposed','summary':'minimal fix','files':['src/components/CustomTitle.astro'],'remaining_risks':[],'patch':patch}
elif 'atlas-tester' in prompt:
    data = {'verdict':'ready','coverage':'partial','required_workflows':['validate.yml','atlas-autonomous-quality.yml'],'limitations':['not clinical validation']}
elif 'atlas-reviewer' in prompt:
    data = {'verdict':'approve','blockers':[],'important_findings':[],'suggestions':[]}
elif 'atlas-security-auditor' in prompt:
    data = {'verdict':'pass','risk':'low','findings':[],'reasoning':'no added risky patterns'}
elif 'atlas-medical-auditor' in prompt:
    data = {'verdict':'pass','clinical_impact':'none','reasoning':'metadata-only presentation'}
elif 'atlas-documenter' in prompt:
    data = {'documentation_required':False,'reasoning':'no contract change'}
else:
    raise SystemExit('Unknown agent prompt')
print(json.dumps(data))
"""
    fake_script = fake_script.replace('PATCH_PLACEHOLDER', repr(patch))
    fake_aider.write_text(fake_script)
    fake_aider.chmod(0o755)

    subprocess.run(['git', 'init', '-q'], cwd=root, check=True)
    subprocess.run(['git', 'config', 'user.email', 'fake@example.invalid'], cwd=root, check=True)
    subprocess.run(['git', 'config', 'user.name', 'Fake'], cwd=root, check=True)
    subprocess.run(['git', 'add', '.'], cwd=root, check=True)
    subprocess.run(['git', 'commit', '-qm', 'initial'], cwd=root, check=True)

    env = os.environ.copy()
    env.update({
        'PATH': str(bin_dir) + os.pathsep + env['PATH'],
        'GROQ_API_KEY': 'fake-groq-key', 'GROQ_MODEL': 'qwen/qwen3.8-27b',
        'GITHUB_OUTPUT': str(output_github), 'PYTHONDONTWRITEBYTECODE': '1',
    })
    command = [
        sys.executable, str(root / 'scripts/atlas_agent_pipeline.py'),
        '--report', str(report_file), '--candidate-file', str(candidates),
        '--discovery-allowlist', str(discovery), '--fix-allowlist', str(fix),
        '--output-dir', str(out), '--repo-root', str(root),
    ]
    run = subprocess.run(command, env=env, text=True, capture_output=True)
    print(run.stdout)
    print(run.stderr)
    if run.returncode:
        raise SystemExit(run.returncode)

    decision = json.loads((out / 'atlas-agent-decision.json').read_text())
    assert decision['status'] == 'ready', decision
    assert (root / TARGET).read_text() == new
    assert subprocess.check_output(['git', 'diff', '--name-only'], cwd=root, text=True).splitlines() == [TARGET]
    assert len(list(out.glob('*-aider.log'))) == 7
    assert set(decision['agents']) == {
        'atlas-explorer', 'atlas-developer', 'atlas-tester', 'atlas-reviewer',
        'atlas-security-auditor', 'atlas-medical-auditor', 'atlas-documenter',
    }
    print('FAKE END-TO-END PIPELINE PASSED:', decision['status'], 'agents=', sorted(decision['agents']))
