/** Error codes the intake endpoint returns, and what the user is told. Shared by server and UI. */
export const INTAKE_ERRORS = {
  disabled: "Describing your workload in words is switched off right now. The form below works the same.",
  unavailable: "Automatic intake is temporarily unavailable. The form below works the same.",
  rate_limited: "That's a lot of tries from your network. Wait a minute, or fill in the form below.",
  daily_cap: "We've reached today's limit for automatic intake. The form below works the same.",
  invalid_request: "Describe your workload in 10 to 2,000 characters.",
  no_workload: "We couldn't find an LLM workload in that. Try naming the model, the task, and roughly how many requests.",
  timeout: "That took too long, so we stopped. Try again, or fill in the form below.",
  invalid_output: "We couldn't turn that into workload lines. Try rephrasing, or fill in the form below.",
  refusal: "We couldn't process that description. Fill in the form below instead.",
  upstream_error: "Our AI provider didn't respond. Try again in a moment, or fill in the form below.",
} as const;

export type IntakeErrorCode = keyof typeof INTAKE_ERRORS;
