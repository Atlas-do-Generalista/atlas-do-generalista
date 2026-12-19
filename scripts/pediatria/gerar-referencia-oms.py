#!/usr/bin/env python3
"""Gera as tabelas LMS pediátricas da OMS usadas pelo Atlas.

Uso (na raiz do repositório):
    python3 scripts/pediatria/gerar-referencia-oms.py

O script baixa as planilhas oficiais da OMS, extrai as colunas L, M e S e
reescreve os arquivos em src/lib/pediatrics/growth/data/. Requer apenas a
biblioteca padrão do Python 3 e acesso à internet.

Fontes:
- OMS 2006 (0-5 anos): https://www.who.int/tools/child-growth-standards
- OMS 2007 (5-19 anos): https://www.who.int/tools/growth-reference-data-for-5to19-years
"""

import csv
import io
import json
import os
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
import zipfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT_DIR = os.path.join(ROOT, 'src', 'lib', 'pediatrics', 'growth', 'data')

NS = {
    'm': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main',
    'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
}

URLS = {
    'wfa_b_05': 'https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/weight-for-age/wfa_boys_0-to-5-years_zscores.xlsx',
    'wfa_g_05': 'https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/weight-for-age/wfa_girls_0-to-5-years_zscores.xlsx',
    'lhfa_b_02': 'https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/length-height-for-age/lhfa_boys_0-to-2-years_zscores.xlsx',
    'lhfa_g_02': 'https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/length-height-for-age/lhfa_girls_0-to-2-years_zscores.xlsx',
    'lhfa_b_25': 'https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/length-height-for-age/lhfa_boys_2-to-5-years_zscores.xlsx',
    'lhfa_g_25': 'https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/length-height-for-age/lhfa_girls_2-to-5-years_zscores.xlsx',
    'wfl_b_02': 'https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/weight-for-length-height/wfl_boys_0-to-2-years_zscores.xlsx',
    'wfl_g_02': 'https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/weight-for-length-height/wfl_girls_0-to-2-years_zscores.xlsx',
    'wfh_b_25': 'https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/weight-for-length-height/wfh_boys_2-to-5-years_zscores.xlsx',
    'wfh_g_25': 'https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/weight-for-length-height/wfh_girls_2-to-5-years_zscores.xlsx',
    'bmi_b_02': 'https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/body-mass-index-for-age/bmi_boys_0-to-2-years_zcores.xlsx',
    'bmi_g_02': 'https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/body-mass-index-for-age/bmi_girls_0-to-2-years_zscores.xlsx',
    'bmi_b_25': 'https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/body-mass-index-for-age/bmi_boys_2-to-5-years_zscores.xlsx',
    'bmi_g_25': 'https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/body-mass-index-for-age/bmi_girls_2-to-5-years_zscores.xlsx',
    'hcfa_b_05': 'https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/head-circumference-for-age/hcfa-boys-0-5-zscores.xlsx',
    'hcfa_g_05': 'https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/head-circumference-for-age/hcfa-girls-0-5-zscores.xlsx',
    'acfa_b_05': 'https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/arm-circumference-for-age/expanded-tables/acfa-boys-zscore-expanded-tables.xlsx',
    'acfa_g_05': 'https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/arm-circumference-for-age/expanded-tables/acfa-girls-zscore-expanded-tables.xlsx',
    'hfa_b_519': 'https://cdn.who.int/media/docs/default-source/child-growth/growth-reference-5-19-years/height-for-age-(5-19-years)/hfa-boys-z-who-2007-exp.xlsx',
    'hfa_g_519': 'https://cdn.who.int/media/docs/default-source/child-growth/growth-reference-5-19-years/height-for-age-(5-19-years)/hfa-girls-z-who-2007-exp.xlsx',
    'bmi_b_519': 'https://cdn.who.int/media/docs/default-source/child-growth/growth-reference-5-19-years/bmi-for-age-(5-19-years)/bmi-boys-z-who-2007-exp.xlsx',
    'bmi_g_519': 'https://cdn.who.int/media/docs/default-source/child-growth/growth-reference-5-19-years/bmi-for-age-(5-19-years)/bmi-girls-z-who-2007-exp.xlsx',
    'wfa_b_510': 'https://cdn.who.int/media/docs/default-source/child-growth/growth-reference-5-19-years/weight-for-age-(5-10-years)/hfa-boys-z-who-2007-exp_0ff9c43c-8cc0-4c23-9fc6-81290675e08b.xlsx',
    'wfa_g_510': 'https://cdn.who.int/media/docs/default-source/child-growth/growth-reference-5-19-years/weight-for-age-(5-10-years)/hfa-girls-z-who-2007-exp_7ea58763-36a2-436d-bef0-7fcfbadd2820.xlsx',
}


def column_index(ref):
    letters = re.match(r'[A-Z]+', ref).group(0)
    index = 0
    for letter in letters:
        index = index * 26 + (ord(letter) - 64)
    return index - 1


def xlsx_rows(payload):
    """Lê a primeira planilha de um xlsx e devolve linhas como listas de texto."""
    archive = zipfile.ZipFile(io.BytesIO(payload))
    shared = []
    if 'xl/sharedStrings.xml' in archive.namelist():
        root = ET.fromstring(archive.read('xl/sharedStrings.xml'))
        for item in root.findall('m:si', NS):
            shared.append(''.join(node.text or '' for node in item.iter('{%s}t' % NS['m'])))
    workbook = ET.fromstring(archive.read('xl/workbook.xml'))
    sheet = workbook.findall('m:sheets/m:sheet', NS)[0]
    rels = ET.fromstring(archive.read('xl/_rels/workbook.xml.rels'))
    target = {rel.get('Id'): rel.get('Target') for rel in rels}[sheet.get('{%s}id' % NS['r'])]
    if not target.startswith('xl/'):
        target = 'xl/' + target
    worksheet = ET.fromstring(archive.read(target))
    rows = []
    for row in worksheet.findall('m:sheetData/m:row', NS):
        values = {}
        for cell in row.findall('m:c', NS):
            kind = cell.get('t')
            raw = cell.find('m:v', NS)
            inline = cell.find('m:is', NS)
            if kind == 's' and raw is not None:
                value = shared[int(raw.text)]
            elif kind == 'inlineStr' and inline is not None:
                value = ''.join(node.text or '' for node in inline.iter('{%s}t' % NS['m']))
            else:
                value = raw.text if raw is not None else ''
            values[column_index(cell.get('r'))] = value
        if values:
            rows.append([values.get(i, '') for i in range(max(values) + 1)])
    return rows


def lms_rows(payload):
    rows = xlsx_rows(payload)
    reader = csv.reader(io.StringIO('\n'.join(','.join(row) for row in rows)))
    header = next(reader)
    index = {name.strip(): position for position, name in enumerate(header)}
    out = []
    for row in reader:
        if not row or not row[0].strip():
            continue
        entry = [float(row[0]), float(row[index['L']]), float(row[index['M']]), float(row[index['S']])]
        out.append(entry)
    return out


def format_rows(rows):
    return ',\n'.join('  [' + ', '.join(json.dumps(value) for value in row) + ']' for row in rows)


HEADER = """// Arquivo gerado a partir das tabelas LMS oficiais da OMS.
// Fonte: {url}
// Não editar manualmente: regenere com scripts/pediatria/gerar-referencia-oms.py.
// Revisão clínica: pendente_revisao.
import type {{ LmsRow }} from '../types';

"""


def write(name, url, tables):
    parts = [HEADER.format(url=url)]
    for export, comment, data in tables:
        parts.append(f'// {comment}\n' if comment else '')
        parts.append(f'export const {export}: readonly LmsRow[] = [\n{format_rows(data)}\n];\n\n')
    with open(os.path.join(OUT_DIR, name), 'w') as handle:
        handle.write(''.join(parts))


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    cache = {}
    for key, url in URLS.items():
        sys.stderr.write(f'Baixando {key}...\n')
        request = urllib.request.Request(url, headers={'User-Agent': 'Atlas-do-Generalista/1.0 (+https://atlas-do-generalista.github.io)'})
        with urllib.request.urlopen(request, timeout=60) as response:
            cache[key] = lms_rows(response.read())

    def rows(key):
        return cache[key]

    def merge(first, second, limit):
        return [row for row in rows(first) if row[0] < limit] + rows(second)

    write('who-2006-weight-for-age.ts', 'https://www.who.int/tools/child-growth-standards/standards/weight-for-age', [
        ('WHO_2006_WEIGHT_FOR_AGE_BOYS', '', rows('wfa_b_05')),
        ('WHO_2006_WEIGHT_FOR_AGE_GIRLS', '', rows('wfa_g_05')),
    ])
    write('who-2006-length-height-for-age.ts', 'https://www.who.int/tools/child-growth-standards/standards/length-height-for-age', [
        ('WHO_2006_LENGTH_HEIGHT_FOR_AGE_BOYS', '0-23 meses: comprimento deitado; 24-60 meses: estatura em pé.', merge('lhfa_b_02', 'lhfa_b_25', 24)),
        ('WHO_2006_LENGTH_HEIGHT_FOR_AGE_GIRLS', '0-23 meses: comprimento deitado; 24-60 meses: estatura em pé.', merge('lhfa_g_02', 'lhfa_g_25', 24)),
    ])
    write('who-2006-weight-for-length-height.ts', 'https://www.who.int/tools/child-growth-standards/standards/weight-for-length-height', [
        ('WHO_2006_WEIGHT_FOR_LENGTH_BOYS', 'Menores de 24 meses: peso para comprimento deitado (45-110 cm).', rows('wfl_b_02')),
        ('WHO_2006_WEIGHT_FOR_LENGTH_GIRLS', 'Menores de 24 meses: peso para comprimento deitado (45-110 cm).', rows('wfl_g_02')),
        ('WHO_2006_WEIGHT_FOR_HEIGHT_BOYS', '24-60 meses: peso para estatura em pé (65-120 cm).', rows('wfh_b_25')),
        ('WHO_2006_WEIGHT_FOR_HEIGHT_GIRLS', '24-60 meses: peso para estatura em pé (65-120 cm).', rows('wfh_g_25')),
    ])
    write('who-2006-bmi-for-age.ts', 'https://www.who.int/toolkits/child-growth-standards/standards/body-mass-index-for-age-bmi-for-age', [
        ('WHO_2006_BMI_FOR_AGE_BOYS', '0-23 meses: IMC derivado de comprimento deitado; 24-60 meses: estatura em pé.', merge('bmi_b_02', 'bmi_b_25', 24)),
        ('WHO_2006_BMI_FOR_AGE_GIRLS', '0-23 meses: IMC derivado de comprimento deitado; 24-60 meses: estatura em pé.', merge('bmi_g_02', 'bmi_g_25', 24)),
    ])
    write('who-2006-head-circumference-for-age.ts', 'https://www.who.int/tools/child-growth-standards/standards/head-circumference-for-age', [
        ('WHO_2006_HEAD_CIRCUMFERENCE_FOR_AGE_BOYS', '', rows('hcfa_b_05')),
        ('WHO_2006_HEAD_CIRCUMFERENCE_FOR_AGE_GIRLS', '', rows('hcfa_g_05')),
    ])
    write('who-2006-arm-circumference-for-age.ts', 'https://www.who.int/tools/child-growth-standards/standards/arm-circumference-for-age', [
        ('WHO_2006_ARM_CIRCUMFERENCE_FOR_AGE_BOYS', 'Circunferência braquial, sexo masculino. x = idade em dias (3-60 meses).', rows('acfa_b_05')),
        ('WHO_2006_ARM_CIRCUMFERENCE_FOR_AGE_GIRLS', 'Circunferência braquial, sexo feminino. x = idade em dias (3-60 meses).', rows('acfa_g_05')),
    ])
    write('who-2007-height-for-age.ts', 'https://www.who.int/tools/growth-reference-data-for-5to19-years/indicators/height-for-age', [
        ('WHO_2007_HEIGHT_FOR_AGE_BOYS', '', rows('hfa_b_519')),
        ('WHO_2007_HEIGHT_FOR_AGE_GIRLS', '', rows('hfa_g_519')),
    ])
    write('who-2007-bmi-for-age.ts', 'https://www.who.int/tools/growth-reference-data-for-5to19-years/indicators/bmi-for-age', [
        ('WHO_2007_BMI_FOR_AGE_BOYS', '', rows('bmi_b_519')),
        ('WHO_2007_BMI_FOR_AGE_GIRLS', '', rows('bmi_g_519')),
    ])
    write('who-2007-weight-for-age-5-10.ts', 'https://www.who.int/tools/growth-reference-data-for-5to19-years/indicators/weight-for-age-5to10-years', [
        ('WHO_2007_WEIGHT_FOR_AGE_5_10_BOYS', '', rows('wfa_b_510')),
        ('WHO_2007_WEIGHT_FOR_AGE_5_10_GIRLS', '', rows('wfa_g_510')),
    ])
    sys.stderr.write('Referências geradas.\n')


if __name__ == '__main__':
    main()
