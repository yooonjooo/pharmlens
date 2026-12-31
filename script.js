'use strict';
const benchmarks = {
  "tdc": {
    "title": "TDC · Macro-F1 (higher is better)",
    "columns": [
      "Model",
      "BBBP",
      "DILI",
      "HIA",
      "Bioavailability",
      "Average"
    ],
    "groups": [
      {
        "label": "General LLMs",
        "rows": [
          [
            "Llama3.1",
            0.424,
            0.427,
            0.534,
            0.537,
            0.481
          ],
          [
            "GPT-4o",
            0.613,
            0.553,
            0.637,
            0.626,
            0.607
          ],
          [
            "DeepSeek-V4-Pro",
            0.668,
            0.659,
            0.718,
            0.659,
            0.676
          ],
          [
            "Qwen3.7-max",
            0.701,
            0.615,
            0.805,
            0.616,
            0.684
          ]
        ]
      },
      {
        "label": "Domain LLMs",
        "rows": [
          [
            "Galactica 30B",
            0.565,
            0.324,
            0.332,
            0.479,
            0.425
          ],
          [
            "TxGemma-Chat-27B",
            0.616,
            0.552,
            0.541,
            0.585,
            0.574
          ]
        ]
      },
      {
        "label": "Molecular LLMs",
        "rows": [
          [
            "Mol-LLaMA",
            0.508,
            0.426,
            0.509,
            0.449,
            0.472
          ],
          [
            "EDT-Former",
            0.549,
            0.35,
            0.466,
            0.433,
            0.449
          ]
        ]
      },
      {
        "label": "Multi-Agents",
        "rows": [
          [
            "CLADD",
            0.603,
            0.411,
            0.538,
            0.538,
            0.522
          ],
          [
            "PharmLens",
            0.726,
            0.669,
            0.875,
            0.694,
            0.741
          ]
        ]
      }
    ],
    "note": "Representative models from each model family in the paper. Average is the unweighted mean across four endpoints. BBBP: blood–brain barrier penetration; DILI: drug-induced liver injury; HIA: human intestinal absorption."
  },
  "unitox": {
    "title": "UniTox · Macro-F1 on all test molecules (higher is better)",
    "columns": [
      "Model",
      "Circulatory",
      "Metabolic",
      "Sensory",
      "Reproductive",
      "Average"
    ],
    "groups": [
      {
        "label": "General LLMs",
        "rows": [
          [
            "Llama3.1",
            0.387,
            0.41,
            0.344,
            0.384,
            0.381
          ],
          [
            "GPT-4o",
            0.463,
            0.526,
            0.437,
            0.532,
            0.489
          ],
          [
            "DeepSeek-V4-Pro",
            0.491,
            0.523,
            0.486,
            0.587,
            0.522
          ],
          [
            "Qwen3.7-max",
            0.473,
            0.506,
            0.539,
            0.607,
            0.531
          ]
        ]
      },
      {
        "label": "Domain LLMs",
        "rows": [
          [
            "Galactica 30B",
            0.377,
            0.346,
            0.546,
            0.368,
            0.409
          ],
          [
            "TxGemma-Chat-27B",
            0.419,
            0.477,
            0.506,
            0.558,
            0.49
          ]
        ]
      },
      {
        "label": "Molecular LLMs",
        "rows": [
          [
            "Mol-LLaMA",
            0.426,
            0.42,
            0.415,
            0.485,
            0.437
          ],
          [
            "EDT-Former",
            0.465,
            0.47,
            0.333,
            0.448,
            0.429
          ]
        ]
      },
      {
        "label": "Multi-Agents",
        "rows": [
          [
            "CLADD",
            0.493,
            0.534,
            0.388,
            0.403,
            0.455
          ],
          [
            "PharmLens",
            0.507,
            0.558,
            0.619,
            0.67,
            0.588
          ]
        ]
      }
    ],
    "note": "Representative models from each model family in the paper. Eight toxicity endpoints are grouped into four physiological systems. Group scores are molecule-count-weighted Macro-F1 averages; Average is the unweighted mean across the four groups."
  }
};

function renderBenchmark(key) {
  const data = benchmarks[key];
  const table = document.querySelector('#results-table');
  table.setAttribute('aria-label', data.title);
  const headRow = document.createElement('tr');
  for (const name of data.columns) {
    const cell = document.createElement('th'); cell.scope = 'col'; cell.textContent = name; headRow.append(cell);
  }
  table.querySelector('thead').replaceChildren(headRow);
  for (const body of [...table.tBodies]) body.remove();
  for (const group of data.groups) {
    const body = document.createElement('tbody');
    const groupRow = document.createElement('tr'); groupRow.className = 'model-family';
    const label = document.createElement('th'); label.scope = 'rowgroup'; label.colSpan = data.columns.length; label.textContent = group.label;
    groupRow.append(label); body.append(groupRow);
    for (const values of group.rows) {
      const row = document.createElement('tr');
      if (values[0] === 'PharmLens') row.className = 'ours';
      values.forEach((value, index) => {
        const cell = document.createElement(index ? 'td' : 'th');
        if (!index) cell.scope = 'row';
        cell.textContent = index ? value.toFixed(3) : value;
        if (!index && value === 'PharmLens') { const tag = document.createElement('span'); tag.textContent = 'Ours'; cell.append(' ', tag); }
        row.append(cell);
      });
      body.append(row);
    }
    table.append(body);
  }
  document.querySelector('#benchmark-note').textContent = data.note;
  for (const choice of document.querySelectorAll('[data-benchmark]')) {
    const active = choice.dataset.benchmark === key;
    choice.classList.toggle('selected', active); choice.setAttribute('aria-pressed', String(active));
  }
}
for (const button of document.querySelectorAll('[data-benchmark]')) {
  button.addEventListener('click', () => renderBenchmark(button.dataset.benchmark));
}
