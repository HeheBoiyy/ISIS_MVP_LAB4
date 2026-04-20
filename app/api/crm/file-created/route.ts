import { NextRequest, NextResponse } from "next/server"

type FileCreatedPayload = {
  fileId: string
  fileName: string
  fileType: "document" | "image" | "video" | "archive"
  sizeBytes: number
  path: string
  userEmail: string
  deviceName: string
  uploadedAt: string
  syncStatus: "pending" | "in_progress" | "done" | "failed"
}

function asText(value: unknown): string {
  if (typeof value === "string") return value
  if (typeof value === "number") return String(value)
  return ""
}

function asNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function buildBitrixEndpoint(raw: string): string {
  const normalized = raw.replace(/\/+$/, "")
  if (normalized.endsWith(".json")) return normalized
  return `${normalized}/crm.item.add.json`
}

function normalizeBitrixFieldCode(code: string): string {
  const trimmed = code.trim()
  if (/^UF_CRM_/i.test(trimmed)) {
    const rest = trimmed.replace(/^UF_CRM_/i, "")
    return `ufCrm${rest}`
  }
  return trimmed
}

function buildBitrixFields(payload: FileCreatedPayload): Record<string, unknown> {
  const sizeMb = (payload.sizeBytes / (1024 * 1024)).toFixed(2)
  const uploadedAtDateOnly = payload.uploadedAt.includes("T")
    ? payload.uploadedAt.split("T")[0]
    : payload.uploadedAt
  const commentText = [
    `File ID: ${payload.fileId}`,
    `Type: ${payload.fileType}`,
    `Size MB: ${sizeMb}`,
    `Path: ${payload.path}`,
    `User: ${payload.userEmail}`,
    `Device: ${payload.deviceName}`,
    `Uploaded at: ${payload.uploadedAt}`,
    `Sync status: ${payload.syncStatus}`,
  ].join("\n")

  const fields: Record<string, unknown> = {
    TITLE: payload.fileName,
    title: payload.fileName,
    COMMENTS: commentText,
    comments: commentText,
  }

  const mappedFields: Array<[string | undefined, unknown]> = [
    [process.env.CRM_BITRIX_FIELD_FILE_ID, payload.fileId],
    [process.env.CRM_BITRIX_FIELD_FILE_TYPE, payload.fileType],
    [process.env.CRM_BITRIX_FIELD_FILE_SIZE_MB, Number(sizeMb)],
    [process.env.CRM_BITRIX_FIELD_FILE_PATH, payload.path],
    [process.env.CRM_BITRIX_FIELD_USER_EMAIL, payload.userEmail],
    [process.env.CRM_BITRIX_FIELD_DEVICE_NAME, payload.deviceName],
    [process.env.CRM_BITRIX_FIELD_UPLOADED_AT, uploadedAtDateOnly],
    [process.env.CRM_BITRIX_FIELD_SYNC_STATUS, payload.syncStatus],
  ]

  for (const [fieldCode, value] of mappedFields) {
    if (!fieldCode) continue
    const legacyCode = fieldCode.trim()
    const itemApiCode = normalizeBitrixFieldCode(legacyCode)

    // Bitrix APIs are inconsistent across methods; send both key styles.
    fields[legacyCode] = value
    fields[itemApiCode] = value
  }

  return fields
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<FileCreatedPayload>

    const payload: FileCreatedPayload = {
      fileId: asText(body.fileId),
      fileName: asText(body.fileName),
      fileType: (body.fileType as FileCreatedPayload["fileType"]) || "document",
      sizeBytes: asNumber(body.sizeBytes),
      path: asText(body.path),
      userEmail: asText(body.userEmail),
      deviceName: asText(body.deviceName),
      uploadedAt: asText(body.uploadedAt) || new Date().toISOString(),
      syncStatus: (body.syncStatus as FileCreatedPayload["syncStatus"]) || "done",
    }

    if (!payload.fileId || !payload.fileName) {
      return NextResponse.json({ ok: false, message: "fileId and fileName are required" }, { status: 400 })
    }

    const provider = (process.env.CRM_PROVIDER || "bitrix24").toLowerCase()

    if (provider === "bitrix24") {
      const webhook = process.env.CRM_BITRIX_WEBHOOK_URL
      const entityTypeId = Number(process.env.CRM_BITRIX_ENTITY_TYPE_ID || "0")

      if (!webhook || !entityTypeId) {
        return NextResponse.json({ ok: false, message: "Bitrix24 is not configured" }, { status: 202 })
      }

      const response = await fetch(buildBitrixEndpoint(webhook), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entityTypeId,
          fields: buildBitrixFields(payload),
        }),
        cache: "no-store",
      })

      const result = await response.json().catch(() => null)
      if (!response.ok || result?.error) {
        return NextResponse.json(
          {
            ok: false,
            message: "Bitrix24 rejected request",
            details: result?.error_description || result?.error || response.statusText,
          },
          { status: 502 },
        )
      }

      const debug = req.nextUrl.searchParams.get("debug") === "1"
      if (debug) {
        return NextResponse.json({
          ok: true,
          provider: "bitrix24",
          crmId: result?.result || null,
          sentFields: buildBitrixFields(payload),
          bitrixResult: result,
        })
      }

      return NextResponse.json({ ok: true, provider: "bitrix24", crmId: result?.result || null })
    }

    const webhookUrl = process.env.CRM_WEBHOOK_URL
    if (!webhookUrl) {
      return NextResponse.json({ ok: false, message: "CRM webhook is not configured" }, { status: 202 })
    }

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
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
