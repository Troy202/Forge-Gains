import SwiftUI

struct AuthView: View {
    enum Mode { case signIn, signUp, confirm, forgot, reset }
    @EnvironmentObject var auth: AuthStore
    @State var mode = Mode.signIn
    @State var email = ""
    @State var password = ""
    @State var again = ""
    @State var code = ""
    @State var twoFactor = ""
    @State var birthYear = 0
    @State var browsing = false
    @AppStorage("tooYoung") var tooYoung = false

    private var thisYear: Int { Day.calendar.component(.year, from: Date()) }
    private var strong: Bool {
        password.count >= 12
            && password.contains(where: \.isUppercase)
            && password.contains(where: \.isLowercase)
            && password.contains(where: \.isNumber)
    }
    private var cleanEmail: String { email.trimmingCharacters(in: .whitespaces).lowercased() }

    var body: some View {
        NavigationStack {
            IronForm {
                Section {
                    TextField("Email", text: $email)
                        .textContentType(.username).keyboardType(.emailAddress)
                        .textInputAutocapitalization(.never).autocorrectionDisabled()
                        .disabled(mode == .confirm || mode == .reset)
                    if mode == .signIn {
                        SecureField("Password", text: $password).textContentType(.password)
                    }
                    if mode == .confirm || mode == .reset {
                        TextField("Code from email", text: $code)
                            .keyboardType(.numberPad).textContentType(.oneTimeCode)
                    }
                    if mode == .signUp {
                        Picker("Birth year", selection: $birthYear) {
                            Text("Choose").tag(0)
                            ForEach((thisYear - 90...thisYear).reversed(), id: \.self) { Text(String($0)).tag($0) }
                        }
                    }
                    if mode == .signUp || mode == .reset {
                        SecureField("New password", text: $password).textContentType(.newPassword)
                        SecureField("Repeat password", text: $again).textContentType(.newPassword)
                    }
                    if mode == .reset {
                        TextField("Authenticator code (only if 2FA is on)", text: $twoFactor).keyboardType(.numberPad)
                    }
                } footer: {
                    if mode == .signUp || mode == .reset {
                        Text("At least 12 characters with upper case, lower case and a number.")
                    }
                }

                Section {
                    switch mode {
                    case .signIn:
                        AsyncButton(title: "Sign in", disabled: email.isEmpty || password.isEmpty) {
                            try await auth.signIn(email: cleanEmail, password: password)
                        }
                        Button { go(.signUp) } label: { Label("Create account", systemImage: "figure.run") }
                        Button { go(.forgot) } label: { Label("Forgot password?", systemImage: "key.fill") }
                    case .signUp:
                        if tooYoung {
                            Text("You can't make an account yet. You can still browse every exercise and watch the demonstrations.")
                        }
                        AsyncButton(title: "Create account", disabled: tooYoung || birthYear == 0 || email.isEmpty || !strong || password != again) {
                            // Remembered on this device so the answer can't simply be changed.
                            guard Age.canHaveAccount(birthYear) else { tooYoung = true; return }
                            try await auth.signUp(email: cleanEmail, password: password)
                            go(.confirm)
                        }
                    case .confirm:
                        AsyncButton(title: "Confirm email", disabled: code.count < 6) {
                            try await auth.confirm(email: cleanEmail, code: code)
                        }
                    case .forgot:
                        AsyncButton(title: "Email me a code", disabled: email.isEmpty) {
                            try await auth.sendReset(email: cleanEmail)
                            go(.reset)
                        }
                    case .reset:
                        AsyncButton(title: "Set new password", disabled: code.count < 6 || !strong || password != again) {
                            try await auth.resetPassword(email: cleanEmail, code: code,
                                                         newPassword: password, twoFactor: twoFactor)
                        }
                    }
                    if mode != .signIn {
                        Button("Back to sign in") {
                            Task {
                                if mode == .reset { await auth.signOut() }
                                go(.signIn)
                            }
                        }
                    }
                }
            }
            .safeAreaInset(edge: .bottom) {
                Button { browsing = true } label: { Label("Browse exercises without an account", systemImage: "dumbbell.fill") }
                    .padding()
            }
            .sheet(isPresented: $browsing) { NavigationStack { LibraryView(browseOnly: true) } }
            .navigationTitle("Forge Gains")
        }
    }

    private func go(_ next: Mode) {
        password = ""; again = ""; code = ""; twoFactor = ""
        mode = next
    }
}

struct TwoFactorView: View {
    @EnvironmentObject var auth: AuthStore
    @State var code = ""

    var body: some View {
        IronForm {
            Section("Enter the code from your authenticator app") {
                TextField("6-digit code", text: $code).keyboardType(.numberPad).textContentType(.oneTimeCode)
                AsyncButton(title: "Verify", disabled: code.count != 6) {
                    try await auth.verifyTwoFactor(code)
                    await auth.refresh()
                }
                Button("Sign out") { Task { await auth.signOut() } }
            }
        }
    }
}

struct TwoFactorSetupView: View {
    @EnvironmentObject var auth: AuthStore
    @Environment(\.dismiss) var dismiss
    @State var setup: (id: String, secret: String, uri: String)?
    @State var code = ""

    var body: some View {
        IronForm {
            if let setup {
                Section("1. Add this key to an authenticator app") {
                    Text(setup.secret).font(.system(.body, design: .monospaced)).textSelection(.enabled)
                    if let url = URL(string: setup.uri) { Link("Open in authenticator", destination: url) }
                }
                Section("2. Enter the 6-digit code") {
                    TextField("Code", text: $code).keyboardType(.numberPad)
                    AsyncButton(title: "Turn on 2FA", disabled: code.count != 6) {
                        try await auth.finishTwoFactorSetup(factorID: setup.id, code: code)
                        dismiss()
                    }
                }
            } else {
                AsyncButton(title: "Start setup") { setup = try await auth.startTwoFactorSetup() }
            }
        }
        .navigationTitle("Two-factor sign-in")
    }
}
