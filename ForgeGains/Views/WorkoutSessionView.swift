import SwiftUI

struct WorkoutSessionView: View {
    let date: Date
    let items: [DayItem]
    @Environment(\.dismiss) var dismiss
    @State var session: WorkoutSession?
    @State var startedAt = Date()
    @State var logged: [SetLog] = []
    @State var restEnds: Date?

    var body: some View {
        IronList {
            Section {
                if session == nil {
                    AsyncButton(title: "Start timer") {
                        let new = WorkoutSession(day: Day.key(date), started_at: Day.now())
                        try await Backend.insert("workout_sessions", [new])
                        startedAt = Date()
                        session = new
                    }
                } else {
                    LabeledContent("Workout time") { Text(startedAt, style: .timer).monospacedDigit() }
                    if let restEnds {
                        TimelineView(.periodic(from: .now, by: 1)) { context in
                            let left = Int(restEnds.timeIntervalSince(context.date).rounded())
                            LabeledContent("Rest", value: left > 0 ? "\(left)s" : "Go!")
                        }
                    }
                }
            }
            if let session {
                ForEach(items) { item in
                    SetEntry(item: item, sessionID: session.id,
                             done: logged.filter { $0.exercise_id == item.exercise_id }) { log in
                        logged.append(log)
                        restEnds = Date().addingTimeInterval(90)
                    }
                }
                Section {
                    AsyncButton(title: "Finish workout") {
                        try await Backend.finish(session: session.id)
                        dismiss()
                    }
                }
            }
        }
        .navigationTitle("Workout")
    }
}

private struct SetEntry: View {
    let item: DayItem
    let sessionID: UUID
    let done: [SetLog]
    let onSave: (SetLog) -> Void
    @State var reps = 0.0
    @State var weight = 0.0
    @State var seconds = 0.0
    @State var stopwatch: Date?
    @State var best: Double?

    private var timed: Bool { item.seconds != nil }

    var body: some View {
        Section {
            ForEach(done) { log in
                LabeledContent("Set \(log.set_number)",
                               value: log.seconds.map { "\($0) sec" }
                                   ?? "\(log.reps ?? 0) reps @ \(Int(Units.lb(log.weight_kg ?? 0).rounded())) lb")
            }
            if timed {
                if let stopwatch {
                    Text(stopwatch, style: .timer).monospacedDigit()
                    Button("Stop") {
                        seconds = Date().timeIntervalSince(stopwatch).rounded()
                        self.stopwatch = nil
                    }
                    .buttonStyle(.barbell)
                } else {
                    Button { stopwatch = Date() } label: { Label("Start stopwatch", systemImage: "stopwatch.fill") }
                        .buttonStyle(.barbell)
                }
                NumberRow(label: "Seconds", value: $seconds)
            } else {
                NumberRow(label: "Reps", value: $reps)
                NumberRow(label: "Weight (lb)", value: $weight)
            }
            AsyncButton(title: "Log set \(done.count + 1) of \(item.sets)") {
                let log = SetLog(session_id: sessionID, exercise_id: item.exercise_id, set_number: done.count + 1,
                                 reps: timed ? nil : Int(reps), weight_kg: timed ? nil : Units.kg(weight),
                                 seconds: timed ? Int(seconds) : nil)
                try await Backend.insert("set_logs", [log])
                onSave(log)
            }
        } header: {
            Text(ExerciseLibrary.name(item.exercise_id))
        } footer: {
            VStack(alignment: .leading) {
                Text("Target: \(targetText(sets: item.sets, reps: item.reps, seconds: item.seconds))")
                if let best, best > 0 { Text("Your best weight: \(Int(Units.lb(best).rounded())) lb") }
            }
        }
        .task {
            reps = Double(item.reps ?? 0)
            seconds = Double(item.seconds ?? 0)
            let history = (try? await Backend.history(item.exercise_id)) ?? []
            best = history.compactMap(\.weight_kg).max()
        }
    }
}
