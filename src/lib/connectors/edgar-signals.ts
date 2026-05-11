import { FocusAreaId } from "../types";

export interface EdgarQuery {
  signalType: string;
  forms: string[];
  phrases: string[];
  rationale: string;
}

export const edgarSignalsByFocus: Partial<Record<FocusAreaId, EdgarQuery[]>> = {
  "soc-cyber": [
    {
      signalType: "8-K Item 1.05 cyber incident",
      forms: ["8-K"],
      phrases: ['"Item 1.05"', '"cybersecurity incident"', '"material cybersecurity"'],
      rationale: "SEC Item 1.05 disclosures are mandatory cyber incident reports (since Dec 2023)",
    },
    {
      signalType: "Cyber risk-factor language",
      forms: ["10-K"],
      phrases: ['"cybersecurity"', '"information security"', '"data breach"'],
      rationale: "Specificity of cyber risk language in the Risk Factors section signals program maturity",
    },
  ],
  "cloud-infra": [
    {
      signalType: "Cloud / data center CapEx",
      forms: ["10-K", "10-Q"],
      phrases: ['"cloud migration"', '"data center"', '"capital expenditures"'],
      rationale: "Infrastructure investment trends in MD&A and risk factors",
    },
    {
      signalType: "IT modernization risk factors",
      forms: ["10-K"],
      phrases: ['"IT modernization"', '"infrastructure modernization"', '"system upgrade"'],
      rationale: "Disclosed modernization programs and associated risks",
    },
  ],
  "finance-cfo": [
    {
      signalType: "CFO departure (8-K Item 5.02)",
      forms: ["8-K"],
      phrases: ['"Item 5.02"', '"Chief Financial Officer"'],
      rationale: "Officer transitions disclosed in Item 5.02",
    },
    {
      signalType: "Covenant / liquidity / going-concern",
      forms: ["8-K", "10-Q", "10-K"],
      phrases: ['"covenant"', '"going concern"', '"liquidity"', '"margin compression"'],
      rationale: "Financial distress markers",
    },
    {
      signalType: "Days sales outstanding / receivables",
      forms: ["10-Q", "10-K"],
      phrases: ['"days sales outstanding"', '"accounts receivable"', '"DSO"'],
      rationale: "Working capital pressure",
    },
  ],
  "hr-people": [
    {
      signalType: "8-K Item 2.05 workforce reduction",
      forms: ["8-K"],
      phrases: ['"Item 2.05"', '"workforce reduction"', '"reduction in force"', '"restructuring"'],
      rationale: "Layoff and restructuring disclosures",
    },
    {
      signalType: "Headcount and HR-system disclosures",
      forms: ["10-K"],
      phrases: ['"human capital"', '"workforce"', '"attrition"'],
      rationale: "Headcount, attrition, and HR system risk factors",
    },
  ],
  "it-cio": [
    {
      signalType: "Legacy / ERP / CRM modernization",
      forms: ["10-K"],
      phrases: ['"legacy system"', '"ERP"', '"CRM"', '"digital transformation"'],
      rationale: "Modernization initiatives and risks",
    },
  ],
  "devops-eng": [
    {
      signalType: "R&D trajectory and tech-debt language",
      forms: ["10-K"],
      phrases: ['"research and development"', '"technical debt"', '"platform dependency"'],
      rationale: "Engineering investment and risk signals",
    },
  ],
};

export function focusAreasUsingEdgar(): FocusAreaId[] {
  return Object.keys(edgarSignalsByFocus) as FocusAreaId[];
}
