import SwiftUI
import Supabase

@MainActor
final class AuthStore: ObservableObject {
    enum Phase { case loading, signedOut, needsCode, suspended, onboarding, offerPlan, ready, failed(String) }

    @Published var phase: Phase = .loading
    @Published var profile: Profile?
    @Published var isAdmin = false
    /// True while signing in or resetting a password, so the screen isn't swapped mid-flow.
    var busy = false

    private var auth: AuthClient { Backend.client.auth }
    var userID: UUID? { auth.currentUser?.id }

    func refresh() async {
        guard !busy else { return }
        do {
            guard auth.currentSession != nil else { return reset() }
            let user = try await auth.session.user
            let level = try await auth.mfa.getAuthenticatorAssuranceLevel()
            if level.nextLevel == "aal2" && level.currentLevel != "aal2" { phase = .needsCode; return }
            let status = try await Backend.status()
            if status.suspended { phase = .suspended; return }
            isAdmin = status.admin
            profile = try await Backend.profile(user.id)
            if profile == nil { phase = .onboarding }
            else if case .offerPlan = phase {} else { phase = .ready }
        } catch {
            // Never treat a network error as "new user": that would overwrite their profile.
            phase = .failed(error.localizedDescription)
        }
    }

    private func reset() { profile = nil; isAdmin = false; phase = .signedOut }

    func signIn(email: String, password: String) async throws {
        try await auth.signIn(email: email, password: password)
        await refresh()
    }
    func signUp(email: String, password: String) async throws {
        _ = try await auth.signUp(email: email, password: password)
    }
    func confirm(email: String, code: String) async throws {
        _ = try await auth.verifyOTP(email: email, token: code, type: .signup)
        await refresh()
    }
    func sendReset(email: String) async throws {
        try await auth.resetPasswordForEmail(email)
    }
    func resetPassword(email: String, code: String, newPassword: String, twoFactor: String) async throws {
        busy = true
        do {
            if auth.currentSession == nil {
                _ = try await auth.verifyOTP(email: email, token: code, type: .recovery)
            }
            if !twoFactor.isEmpty { try await verifyTwoFactor(twoFactor) }
            _ = try await auth.update(user: UserAttributes(password: newPassword))
            busy = false
            await refresh()
        } catch {
            busy = false
            throw error
        }
    }

    func verifyTwoFactor(_ code: String) async throws {
        guard let factor = try await auth.mfa.listFactors().totp.first else { return }
        _ = try await auth.mfa.challengeAndVerify(
            params: MFAChallengeAndVerifyParams(factorId: factor.id.description.lowercased(), code: code))
    }

    func startTwoFactorSetup() async throws -> (id: String, secret: String, uri: String) {
        // Clear half-finished attempts first.
        for factor in try await auth.mfa.listFactors().all where factor.status != .verified {
            _ = try await auth.mfa.unenroll(params: MFAUnenrollParams(factorId: factor.id.description.lowercased()))
        }
        let response = try await auth.mfa.enroll(
            params: MFATotpEnrollParams(issuer: "Forge Gains", friendlyName: "Forge Gains"))
        guard let totp = response.totp else { throw URLError(.badServerResponse) }
        return (response.id, totp.secret, totp.uri)
    }
    func finishTwoFactorSetup(factorID: String, code: String) async throws {
        _ = try await auth.mfa.challengeAndVerify(
            params: MFAChallengeAndVerifyParams(factorId: factorID, code: code))
    }
    func hasTwoFactor() async -> Bool {
        ((try? await auth.mfa.listFactors().totp.isEmpty) == false)
    }

    func signOut() async {
        try? await auth.signOut()
        reset()
    }
}
