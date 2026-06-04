import { useState } from 'react'
import { getApiMessage } from '../api/httpClient'
import { changePassword } from '../api/userApi'

const learningSteps = [
  {
    number: '01',
    title: 'Choose a quiz',
    description: 'Pick a topic that matches what you want to practice today.',
  },
  {
    number: '02',
    title: 'Complete your attempt',
    description: 'Answer each question carefully before submitting your work.',
  },
  {
    number: '03',
    title: 'Review your result',
    description: 'Use your score to decide which topics need another round.',
  },
]

const emptyPasswordForm = {
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
}

function StudentHomePage({
  currentUser,
  onLogout,
  onRefreshSession,
  isRefreshingSession,
}) {
  const displayName = currentUser?.name || 'Student'
  const [passwordForm, setPasswordForm] = useState(emptyPasswordForm)
  const [passwordError, setPasswordError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  const handleChangePassword = async (event) => {
    event.preventDefault()
    setPasswordError('')
    setPasswordSuccess('')

    if (
      !passwordForm.oldPassword ||
      !passwordForm.newPassword ||
      !passwordForm.confirmPassword
    ) {
      setPasswordError('Please fill in all password fields.')
      return
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('Password confirmation does not match.')
      return
    }

    setIsChangingPassword(true)

    try {
      await changePassword(passwordForm)
      setPasswordForm(emptyPasswordForm)
      setPasswordSuccess('Password updated successfully.')
    } catch (err) {
      setPasswordError(getApiMessage(err, 'Unable to update password.'))
    } finally {
      setIsChangingPassword(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f8ff] text-slate-950">
      <header className="border-b border-indigo-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-indigo-600 text-sm font-black text-white shadow-lg shadow-indigo-200">
              Q
            </div>
            <div>
              <p className="font-bold text-slate-950">Quiz Online</p>
              <p className="text-xs font-medium text-indigo-600">Student space</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefreshSession}
              disabled={isRefreshingSession}
              className="btn btn-secondary hidden sm:inline-flex"
            >
              {isRefreshingSession ? 'Refreshing...' : 'Refresh session'}
            </button>
            <button type="button" onClick={onLogout} className="btn btn-dark">
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <section className="overflow-hidden rounded-3xl bg-indigo-700 text-white shadow-xl shadow-indigo-200/70">
          <div className="grid gap-8 px-6 py-10 sm:px-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-center lg:px-12 lg:py-14">
            <div>
              <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-100">
                Student home
              </span>
              <h1 className="mt-5 max-w-2xl text-3xl font-black leading-tight sm:text-5xl">
                Welcome back, {displayName}
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-7 text-indigo-100 sm:text-base">
                Keep your learning momentum going. Your quizzes, attempts, and
                results will be collected here.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button type="button" disabled className="btn border border-white bg-white text-indigo-700">
                  Browse quizzes soon
                </button>
                <button
                  type="button"
                  disabled
                  className="btn border border-white/30 bg-white/10 text-white"
                >
                  View results soon
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur">
              <p className="text-sm font-bold text-indigo-100">Today&apos;s focus</p>
              <p className="mt-3 text-2xl font-black">Practice consistently</p>
              <p className="mt-2 text-sm leading-6 text-indigo-100">
                Short, focused quiz sessions make it easier to remember what you
                learn.
              </p>
              <div className="mt-6 h-2 overflow-hidden rounded-full bg-indigo-950/30">
                <div className="h-full w-1/3 rounded-full bg-amber-300" />
              </div>
              <p className="mt-2 text-xs font-semibold text-indigo-100">
                Student quiz APIs are coming next
              </p>
            </div>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <StudentStatCard label="Available quizzes" value="--" hint="Waiting for quiz catalog" />
          <StudentStatCard label="Completed" value="--" hint="No attempts recorded yet" />
          <StudentStatCard label="Average score" value="--" hint="Complete a quiz to begin" />
        </section>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.6fr)]">
          <div className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm">
            <div>
              <p className="text-sm font-bold text-indigo-600">Learning path</p>
              <h2 className="mt-1 text-2xl font-black">How your quiz journey works</h2>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {learningSteps.map((step) => (
                <article
                  key={step.number}
                  className="interactive-card rounded-2xl border border-slate-200 bg-slate-50 p-5"
                >
                  <span className="text-xs font-black tracking-widest text-indigo-600">
                    {step.number}
                  </span>
                  <h3 className="mt-4 font-bold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    {step.description}
                  </p>
                </article>
              ))}
            </div>
          </div>

          <aside className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
            <p className="text-sm font-bold text-amber-700">Your account</p>
            <h2 className="mt-1 text-xl font-black">{displayName}</h2>
            <p className="mt-1 break-all text-sm text-slate-600">
              {currentUser?.email}
            </p>
            <p className="mt-2 text-sm text-slate-600">
              {currentUser?.phoneNumber || 'Phone number not provided'}
            </p>
            <div className="mt-6 rounded-xl border border-amber-200 bg-white/70 p-4">
              <p className="text-xs font-black uppercase tracking-wider text-amber-700">
                Role
              </p>
              <p className="mt-2 font-bold text-slate-950">Student</p>
            </div>
            <p className="mt-5 text-sm leading-6 text-slate-600">
              Teacher exam-management actions are hidden from Student accounts.
            </p>

            <div className="my-6 border-t border-amber-200" />

            <h3 className="text-lg font-black text-slate-950">Change password</h3>
            <form className="mt-4 space-y-4" onSubmit={handleChangePassword}>
              <PasswordField
                id="student-old-password"
                label="Old password"
                value={passwordForm.oldPassword}
                autoComplete="current-password"
                onChange={(value) =>
                  setPasswordForm((current) => ({
                    ...current,
                    oldPassword: value,
                  }))
                }
              />
              <PasswordField
                id="student-new-password"
                label="New password"
                value={passwordForm.newPassword}
                autoComplete="new-password"
                onChange={(value) =>
                  setPasswordForm((current) => ({
                    ...current,
                    newPassword: value,
                  }))
                }
              />
              <PasswordField
                id="student-confirm-password"
                label="Confirm new password"
                value={passwordForm.confirmPassword}
                autoComplete="new-password"
                onChange={(value) =>
                  setPasswordForm((current) => ({
                    ...current,
                    confirmPassword: value,
                  }))
                }
              />

              {passwordError && (
                <p className="text-sm font-medium text-red-600">{passwordError}</p>
              )}
              {passwordSuccess && (
                <p className="text-sm font-medium text-teal-700">{passwordSuccess}</p>
              )}

              <button
                type="submit"
                disabled={isChangingPassword}
                className="btn btn-dark w-full"
              >
                {isChangingPassword ? 'Updating...' : 'Update password'}
              </button>
            </form>
          </aside>
        </section>
      </div>
    </main>
  )
}

function PasswordField({ autoComplete, id, label, onChange, value }) {
  return (
    <label className="block text-sm font-medium text-slate-700" htmlFor={id}>
      {label}
      <input
        id={id}
        type="password"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="input-control mt-2"
        autoComplete={autoComplete}
        required
      />
    </label>
  )
}

function StudentStatCard({ label, value, hint }) {
  return (
    <article className="interactive-card rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm">
      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className="mt-3 text-3xl font-black text-indigo-700">{value}</p>
      <p className="mt-2 text-xs font-medium text-slate-500">{hint}</p>
    </article>
  )
}

export default StudentHomePage
