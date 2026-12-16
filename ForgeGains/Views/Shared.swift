import SwiftUI

/// Runs an async action, shows a spinner and reports errors.
struct AsyncButton: View {
    let title: String
    var disabled = false
    let action: () async throws -> Void
    @State var running = false
    @State var error: String?

    var body: some View {
        Button {
            running = true
            Task {
                do { try await action() } catch { self.error = error.localizedDescription }
                running = false
            }
        } label: {
            HStack { Text(title); if running { Spacer(); ProgressView() } }
        }
        .buttonStyle(.barbell)
        .disabled(disabled || running)
        .alert("Something went wrong", isPresented: Binding(get: { error != nil }, set: { if !$0 { error = nil } })) {
            Button("OK", role: .cancel) {}
        } message: { Text(error ?? "") }
    }
}

struct NumberRow: View {
    let label: String
    @Binding var value: Double
    var body: some View {
        LabeledContent(label) {
            TextField(label, value: $value, format: .number)
                .keyboardType(.decimalPad).multilineTextAlignment(.trailing)
        }
    }
}

func targetText(sets: Int, reps: Int?, seconds: Int?) -> String {
    if let seconds {
        return seconds >= 120 ? "\(sets) × \(seconds / 60) min" : "\(sets) × \(seconds) sec"
    }
    return "\(sets) × \(reps ?? 0) reps"
}
