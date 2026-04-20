import { NextRequest, NextResponse } from "next/server"

type FileDeletedPayload = {
  fileId: string
}

function asText(value: unknown): string {
  if (typeof value === "string") return value.trim()
  if (typeof value === "number") return String(value)
  return ""
}

function normalizeBitrixFieldCode(code: string): string {
  const trimmed = code.trim()
  if (/^UF_CRM_/i.test(trimmed)) {
    const rest = trimmed.replace(/^UF_CRM_/i, "")
    return `ufCrm${rest}`
  }
  return trimmed
}

function buildBitrixEndpoint(raw: string, method: string): string {
  const normalized = raw.replace(/\/+$/, "")
  const base = normalized.replace(/\/crm\.item\.[a-z]+\.json$/i, "")
  return `${base}/${method}`
}

async function bitrixRequest(webhook: string, method: string, body: Record<string, unknown>) {
  const response = await fetch(buildBitrixEndpoint(webhook, method), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  })

  const result = await response.json().catch(() => null)
  return { response, result }
}

function extractItemIds(result: any): number[] {
  const items = Array.isArray(result?.result?.items)
    ? result.result.items
    : Array.isArray(result?.result)
      ? result.result
      : []

  return items
    .map((item: any) => Number(item?.id ?? item?.ID ?? 0))
    .filter((id: number) => Number.isFinite(id) && id > 0)
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<FileDeletedPayload>
    const fileId = asText(body.fileId)

    if (!fileId) {
      return NextResponse.json({ ok: false, message: "fileId is required" }, { status: 400 })
    }

    const provider = (process.env.CRM_PROVIDER || "bitrix24").toLowerCase()

    if (provider === "bitrix24") {
      const webhook = process.env.CRM_BITRIX_WEBHOOK_URL
      const entityTypeId = Number(process.env.CRM_BITRIX_ENTITY_TYPE_ID || "0")
      const fileIdFieldRaw = process.env.CRM_BITRIX_FIELD_FILE_ID

      if (!webhook || !entityTypeId || !fileIdFieldRaw) {
        return NextResponse.json({ ok: false, message: "Bitrix24 delete is not configured" }, { status: 202 })
      }

      const normalizedField = normalizeBitrixFieldCode(fileIdFieldRaw)
      const fieldCandidates = normalizedField === fileIdFieldRaw
        ? [normalizedField]
        : [normalizedField, fileIdFieldRaw]

      let idsToDelete: number[] = []
      let lastListError: string | null = null

      for (const fieldCode of fieldCandidates) {
        const { response, result } = await bitrixRequest(webhook, "crm.item.list.json", {
          entityTypeId,
          filter: { [fieldCode]: fileId },
          select: ["id", "ID"],
        })

        if (!response.ok || result?.error) {
          lastListError = result?.error_description || result?.error || response.statusText
          continue
        }

        idsToDelete = extractItemIds(result)
        if (idsToDelete.length > 0) break
      }

      if (idsToDelete.length === 0) {
        return NextResponse.json({
          ok: true,
          provider: "bitrix24",
          deletedCount: 0,
          message: lastListError ? `List warning: ${lastListError}` : "No CRM items found",
        })
      }

      let deletedCount = 0
      for (const id of idsToDelete) {
        const { response, result } = await bitrixRequest(webhook, "crm.item.delete.json", {
          entityTypeId,
          id,
        })

        if (response.ok && !result?.error) {
          deletedCount += 1
        }
      }

      return NextResponse.json({ ok: true, provider: "bitrix24", deletedCount })
    }

    const webhookUrl = process.env.CRM_WEBHOOK_URL
    if (!webhookUrl) {
      return NextResponse.json({ ok: false, message: "CRM webhook is not configured" }, { status: 202 })
    }

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "file_deleted", fileId }),
      cache: "no-store",
    })

    if (!response.ok) {
      return NextResponse.json({ ok: false, message: "CRM webhook request failed" }, { status: 502 })
    }

    return NextResponse.json({ ok: true, provider: "generic" })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error"
    return NextResponse.json({ ok: false, message }, { status: 500 })
  }
}
