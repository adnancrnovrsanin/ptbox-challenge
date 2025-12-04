export type ScanStatus =
  | "PENDING"
  | "RUNNING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";
export type OsintTool = "THE_HARVESTER" | "AMASS";
export type ResultType =
  | "SUBDOMAIN"
  | "EMAIL"
  | "IP_ADDRESS"
  | "ASN"
  | "URL"
  | "LINKEDIN"
  | "OTHER";

export interface ScanRequest {
  domain: string;
  tool: OsintTool;
  sources?: string;
  limit?: number;
  passive?: boolean;
  timeout?: number;
}

export interface Scan {
  id: number;
  domain: string;
  tool: OsintTool;
  status: ScanStatus;
  startTime: string;
  endTime?: string;
  progress: number;
  errorMessage?: string;
  resultCount: number;
  sources?: string;
  limit?: number;
  passive: boolean;
  timeout?: number;
}

export interface ScanResult {
  id: number;
  type: ResultType;
  value: string;
  source?: string;
}

export interface ResultsSummary {
  subdomains: ScanResult[];
  emails: ScanResult[];
  ipAddresses: ScanResult[];
  asns: ScanResult[];
  urls: ScanResult[];
  linkedinProfiles: ScanResult[];
  other: ScanResult[];
  totalCount: number;
}

export interface ScanDetail extends Omit<Scan, "resultCount"> {
  rawOutput?: string;
  results: ResultsSummary;
}

export interface ScanUpdateMessage {
  scanId: number;
  status: ScanStatus;
  progress: number;
  message?: string;
  resultCount: number;
}

export interface ToolInfo {
  id: string;
  name: string;
  dockerImage: string;
  description: string;
  useCases: string[];
  options: ToolOption[];
}

export interface ToolOption {
  name: string;
  type: string;
  description: string;
  defaultValue: string;
  required: boolean;
}

export interface Alert {
  id: string;
  type: "success" | "error" | "info" | "warning";
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  scanId?: number;
}
