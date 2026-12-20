"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { type FormEvent, useId, useState } from "react";
import { useAuthMutation } from "../../_features/auth/queries";
import { startDemo } from "../../_features/auth/sessionSwitch";
import type { AuthMode } from "../../_features/auth/types";
import { isApiEnabled } from "../../_lib/apiClient";
import SegmentedControl from "../ui/SegmentedControl";
import {
  fieldErrorClassName,
  fieldLabelClassName,
  inputClassName,
  primaryButtonClassName,
  secondaryButtonClassName,
} from "../ui/styles";

const MODE_OPTIONS = [
  { value: "login", label: "로그인" },
  { value: "signup", label: "회원가입" },
] as const;

const COPY: Record<
  AuthMode,
  { title: string; description: string; submit: string; pending: string }
> = {
  login: {
    title: "다시 오신 걸 환영해요",
    description: "이메일로 로그인하고 이번 달 가계부를 이어서 기록하세요.",
    submit: "로그인",
    pending: "로그인 중…",
  },
  signup: {
    title: "가계부 시작하기",
    description: "이메일과 비밀번호만 있으면 바로 시작할 수 있어요.",
    submit: "회원가입",
    pending: "가입 중…",
  },
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 8;

type Field = "email" | "password" | "passwordConfirm";
type FieldErrors = Partial<Record<Field, string>>;

function validate(mode: AuthMode, values: Record<Field, string>): FieldErrors {
  const errors: FieldErrors = {};
  const email = values.email.trim();

  if (!email) errors.email = "이메일을 입력해 주세요.";
  else if (!EMAIL_PATTERN.test(email))
    errors.email = "올바른 이메일 형식이 아닙니다.";

  if (!values.password) errors.password = "비밀번호를 입력해 주세요.";
  else if (mode === "signup" && values.password.length < PASSWORD_MIN_LENGTH)
    errors.password = `비밀번호는 ${PASSWORD_MIN_LENGTH}자 이상이어야 합니다.`;

  if (mode === "signup" && values.password !== values.passwordConfirm)
    errors.passwordConfirm = "비밀번호가 일치하지 않습니다.";

  return errors;
}

export default function AuthForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const formId = useId();
  const [mode, setMode] = useState<AuthMode>("login");
  const [values, setValues] = useState<Record<Field, string>>({
    email: "",
    password: "",
    passwordConfirm: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const mutation = useAuthMutation();
  const copy = COPY[mode];

  const fieldId = (field: Field) => `${formId}-${field}`;
  const errorId = (field: Field) => `${formId}-${field}-error`;

  const handleModeChange = (next: AuthMode) => {
    setMode(next);
    setErrors({});
    setValues((prev) => ({ ...prev, passwordConfirm: "" }));
    mutation.reset();
  };

  const handleChange = (field: Field, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mutation.isPending) return;

    const nextErrors = validate(mode, values);
    setErrors(nextErrors);
    const firstInvalid = (
      ["email", "password", "passwordConfirm"] as const
    ).find((field) => nextErrors[field]);
    if (firstInvalid) {
      document.getElementById(fieldId(firstInvalid))?.focus();
      return;
    }

    mutation.mutate(
      {
        mode,
        credentials: { email: values.email.trim(), password: values.password },
      },
      { onSuccess: () => router.replace("/") },
    );
  };

  const handleDemo = () => {
    startDemo(queryClient);
    router.replace("/");
  };

  const renderField = (
    field: Field,
    label: string,
    input: React.InputHTMLAttributes<HTMLInputElement>,
  ) => (
    <div className="flex flex-col gap-2">
      <label htmlFor={fieldId(field)} className={fieldLabelClassName}>
        {label}
      </label>
      <input
        id={fieldId(field)}
        name={field}
        value={values[field]}
        onChange={(event) => handleChange(field, event.target.value)}
        aria-invalid={errors[field] ? true : undefined}
        aria-describedby={errors[field] ? errorId(field) : undefined}
        disabled={mutation.isPending}
        className={`${inputClassName} h-11`}
        {...input}
      />
      {errors[field] && (
        <p id={errorId(field)} className={fieldErrorClassName}>
          {errors[field]}
        </p>
      )}
    </div>
  );

  return (
    <div className="w-full max-w-[360px]">
      <h1 className="text-[24px] leading-8 font-bold tracking-tight">
        {copy.title}
      </h1>
      <p className="mt-2 text-[14px] leading-[22px] text-fg-secondary">
        {copy.description}
      </p>

      <div className="mt-8">
        <SegmentedControl
          name={`${formId}-mode`}
          legend="로그인 또는 회원가입"
          value={mode}
          options={MODE_OPTIONS}
          onChange={handleModeChange}
          disabled={mutation.isPending}
        />
      </div>

      <form
        noValidate
        onSubmit={handleSubmit}
        aria-busy={mutation.isPending}
        className="mt-6 flex flex-col gap-5"
      >
        {renderField("email", "이메일", {
          type: "email",
          autoComplete: "email",
          inputMode: "email",
          placeholder: "you@example.com",
        })}
        {renderField("password", "비밀번호", {
          type: "password",
          autoComplete: mode === "login" ? "current-password" : "new-password",
          placeholder:
            mode === "login"
              ? "비밀번호"
              : `${PASSWORD_MIN_LENGTH}자 이상 입력해 주세요`,
        })}
        {mode === "signup" &&
          renderField("passwordConfirm", "비밀번호 확인", {
            type: "password",
            autoComplete: "new-password",
            placeholder: "비밀번호를 한 번 더 입력해 주세요",
          })}

        <div
          role="alert"
          className="rounded-lg bg-danger/8 px-3.5 py-2.5 text-[13px] leading-5 whitespace-pre-line text-danger empty:hidden"
        >
          {mutation.error ? mutation.error.message : ""}
        </div>

        <button
          type="submit"
          disabled={mutation.isPending}
          className={`${primaryButtonClassName} mt-1 h-11 w-full`}
        >
          {mutation.isPending && (
            <span
              aria-hidden="true"
              className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
            />
          )}
          {mutation.isPending ? copy.pending : copy.submit}
        </button>
      </form>

      <p className="mt-6 text-center text-[13px] text-fg-muted">
        {mode === "login" ? "아직 계정이 없나요? " : "이미 계정이 있나요? "}
        <button
          type="button"
          onClick={() =>
            handleModeChange(mode === "login" ? "signup" : "login")
          }
          className="font-medium text-fg underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg"
        >
          {mode === "login" ? "회원가입" : "로그인"}
        </button>
      </p>

      {isApiEnabled && (
        <div className="mt-6 border-t border-line pt-6">
          <button
            type="button"
            onClick={handleDemo}
            // 로그인 응답을 기다리는 중에 체험을 시작하면 그 로그인이 버려진다.
            disabled={mutation.isPending}
            className={`${secondaryButtonClassName} h-11 w-full`}
          >
            회원가입 없이 둘러보기
          </button>
        </div>
      )}
    </div>
  );
}
