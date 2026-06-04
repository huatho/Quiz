import DashboardPage from './DashboardPage'
import StudentHomePage from './StudentHomePage'

function HomePage({
  currentUser,
  onLogout,
  onRefreshSession,
  isRefreshingSession,
}) {
  const role = currentUser?.role?.toUpperCase()

  if (role === 'TEACHER') {
    return (
      <DashboardPage
        currentUser={currentUser}
        onLogout={onLogout}
        onRefreshSession={onRefreshSession}
        isRefreshingSession={isRefreshingSession}
      />
    )
  }

  if (role === 'STUDENT') {
    return (
      <StudentHomePage
        currentUser={currentUser}
        onLogout={onLogout}
        onRefreshSession={onRefreshSession}
        isRefreshingSession={isRefreshingSession}
      />
    )
  }

  return (
    <main className="app-bg flex min-h-screen items-center justify-center px-4 py-10 text-slate-950">
      <section className="surface-card w-full max-w-md rounded-xl p-6 text-center">
        <p className="text-sm font-semibold text-amber-700">Account role</p>
        <h1 className="mt-2 text-2xl font-semibold">Home is not available</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          This account does not have a supported Student or Teacher role.
        </p>
        <button type="button" onClick={onLogout} className="btn btn-dark mt-6">
          Sign out
        </button>
      </section>
    </main>
  )
}

export default HomePage
