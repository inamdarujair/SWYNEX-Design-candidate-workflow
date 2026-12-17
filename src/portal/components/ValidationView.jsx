import React, { useState, useMemo } from 'react'
import { Play, CheckCircle2, XCircle, Code2 } from 'lucide-react'
import { runBuiltInValidationSuite, validateRecord } from '../workflowEngine'
import { getInitialApplications } from '../dataLoader'
import schemaJson from '../../../schema.json'

export function ValidationView() {
  const sourceRecords = useMemo(() => getInitialApplications(), [])
  const [results, setResults] = useState(() =>
    runBuiltInValidationSuite(sourceRecords)
  )
  const [customJson, setCustomJson] = useState(
    JSON.stringify(
      {
        application_id: 'APPLICATION-0025',
        role: 'owner',
        status: 'pending',
        submitted_date: 'Submitted Date 1',
        reviewer_role: 'recruiter',
      },
      null,
      2
    )
  )
  const [customResult, setCustomResult] = useState(null)

  const handleRerun = () => {
    setResults(runBuiltInValidationSuite(sourceRecords))
  }

  const handleTestCustom = () => {
    try {
      const parsed = JSON.parse(customJson)
      const existingIds = new Set(sourceRecords.map((r) => r.application_id))
      const res = validateRecord(parsed, existingIds)
      setCustomResult(res)
    } catch (err) {
      setCustomResult({
        valid: false,
        errors: [`invalid_json: ${err.message}`],
        warnings: [],
      })
    }
  }

  const passCount = results.filter((r) => r.pass_fail === 'PASS').length

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Validation Suite & JSON Schema
          </h1>
          <p className="text-sm text-slate-600">
            Live browser verification of normal input, missing fields, and permission/transition constraints.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRerun}
          className="inline-flex items-center gap-2 self-start rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 transition shadow-xs"
        >
          <Play className="h-3.5 w-3.5" />
          Re-run Validation Suite ({passCount}/{results.length} PASS)
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Test ID</th>
                <th className="px-4 py-3">Test Case</th>
                <th className="px-4 py-3">Expected</th>
                <th className="px-4 py-3">Observed</th>
                <th className="px-4 py-3">Result</th>
                <th className="px-4 py-3">Evidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {results.map((row) => (
                <tr key={row.test_id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                    {row.test_id}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800">
                    {row.test_case}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{row.expected}</td>
                  <td className="px-4 py-3 text-slate-800">{row.observed}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        row.pass_fail === 'PASS'
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                          : 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20'
                      }`}
                    >
                      {row.pass_fail === 'PASS' ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <XCircle className="h-3 w-3" />
                      )}
                      {row.pass_fail}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                    {row.evidence}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Interactive Record Validator
            </h2>
            <button
              type="button"
              onClick={handleTestCustom}
              className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-900 transition"
            >
              Validate JSON
            </button>
          </div>
          <textarea
            rows={9}
            value={customJson}
            onChange={(e) => setCustomJson(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 font-mono text-xs focus:border-teal-600 focus:outline-none"
          />
          {customResult && (
            <div
              className={`rounded-lg border p-3 text-xs ${
                customResult.valid
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              <div className="font-semibold">
                {customResult.valid ? 'VALID RECORD' : 'INVALID RECORD'}
              </div>
              {customResult.errors.length > 0 && (
                <div className="mt-1 font-mono">
                  Errors: {customResult.errors.join(', ')}
                </div>
              )}
              {customResult.warnings.length > 0 && (
                <div className="mt-1 font-mono text-amber-800">
                  Warnings: {customResult.warnings.join(', ')}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-900">
              Supplied JSON Schema (<code className="font-mono">schema.json</code>)
            </h2>
          </div>
          <pre className="max-h-72 overflow-auto rounded-lg border border-slate-200 bg-slate-900 p-3 font-mono text-[11px] text-slate-100">
            {JSON.stringify(schemaJson, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  )
}
