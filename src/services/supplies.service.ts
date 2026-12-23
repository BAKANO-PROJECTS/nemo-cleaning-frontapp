import APIBase from './httpBase'

export interface SupplyLine {
  item: string
  quantity: number
  unit: string
}

export interface DispatchInput extends SupplyLine {
  branch: string
  date: string
  recipient: string
  note: string
}

export interface Dispatch extends DispatchInput {
  _id: string
  by: string
  voided: boolean
  canVoid: boolean
}

class SuppliesService extends APIBase {
  report(month: string, branch?: string) {
    return this.get<{ month: string; items: Dispatch[]; totals: SupplyLine[] }>('admin/supplies', { month, branch })
  }

  dispatch(body: DispatchInput) {
    return this.post<{ _id: string }>('admin/supplies', body)
  }

  void(id: string) {
    return this.patch<{ ok: boolean }>(`admin/supplies/${id}/void`, {})
  }
}

export const suppliesService = new SuppliesService()
