import SwiftUI

struct LibraryTab: View {
    var body: some View { NavigationStack { LibraryView() } }
}

struct LibraryView: View {
    /// Set when picking exercises for a group or a day.
    var group: WorkoutGroup? = nil
    var date: Date? = nil
    /// True for visitors without an account: watch and read only.
    var browseOnly = false
    @State var search = ""
    @State var muscle = ""
    @State var equipment = ""

    private var results: [Exercise] {
        let allowed = group.flatMap { g in GroupTemplate.all.first { $0.id == g.category }?.muscles } ?? []
        return ExerciseLibrary.all.filter { ex in
            (search.isEmpty || ex.name.localizedCaseInsensitiveContains(search))
                && (muscle.isEmpty ? (allowed.isEmpty || !search.isEmpty || !allowed.isDisjoint(with: ex.muscles))
                                   : ex.muscles.contains(muscle))
                && (equipment.isEmpty || ex.equipment == equipment)
        }
    }

    var body: some View {
        IronList {
            Picker("Muscle", selection: $muscle) {
                Text(group == nil ? "All" : "Suggested").tag("")
                ForEach(ExerciseLibrary.muscleNames, id: \.self) { Text($0.capitalized).tag($0) }
            }
            Picker("Equipment", selection: $equipment) {
                Text("All").tag("")
                ForEach(Array(Set(ExerciseLibrary.all.map(\.equipment))).sorted(), id: \.self) { Text($0.capitalized).tag($0) }
            }
            ForEach(results) { ex in
                NavigationLink {
                    ExerciseDetailView(exercise: ex, group: group, date: date, browseOnly: browseOnly)
                } label: {
                    VStack(alignment: .leading) {
                        Text(ex.name)
                        Text("\(ex.muscles.joined(separator: ", ")) · \(ex.equipment)")
                            .font(.caption).foregroundStyle(.secondary)
                    }
                }
            }
        }
        .searchable(text: $search, prompt: "Search exercises")
        .navigationTitle("Exercises")
    }
}

struct ExerciseDetailView: View {
    let exercise: Exercise
    var group: WorkoutGroup? = nil
    var date: Date? = nil
    var browseOnly = false
    @State var adding = false

    var body: some View {
        IronList {
            ExerciseDemo(exercise: exercise).frame(maxWidth: .infinity, minHeight: 220)
            Section("How to do it") {
                ForEach(Array(exercise.steps.enumerated()), id: \.offset) { i, step in Text("\(i + 1). \(step)") }
            }
            Section {
                LabeledContent("Muscles", value: exercise.muscles.joined(separator: ", ").capitalized)
                LabeledContent("Equipment", value: exercise.equipment.capitalized)
                LabeledContent("Level", value: exercise.level.capitalized)
            }
        }
        .navigationTitle(exercise.name)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar { if !browseOnly { Button("Add") { adding = true } } }
        .sheet(isPresented: $adding) { AddExerciseSheet(exercise: exercise, group: group, date: date) }
    }
}

struct AddExerciseSheet: View {
    let exercise: Exercise
    let group: WorkoutGroup?
    let date: Date?
    @Environment(\.dismiss) var dismiss
    @State var toDay = true
    @State var day = Date()
    @State var groups: [WorkoutGroup] = []
    @State var groupID: UUID?
    @State var sets = 3
    @State var reps = 10
    @State var seconds = 30

    var body: some View {
        NavigationStack {
            IronForm {
                Section(exercise.name) {
                    Picker("Add to", selection: $toDay) { Text("A day").tag(true); Text("A group").tag(false) }
                        .pickerStyle(.segmented)
                    if toDay {
                        DatePicker("Date", selection: $day, displayedComponents: .date)
                    } else {
                        Picker("Group", selection: $groupID) {
                            Text("Choose…").tag(UUID?.none)
                            ForEach(groups) { Text($0.name).tag(UUID?.some($0.id)) }
                        }
                        if groups.isEmpty { Text("Create a group in the Groups tab first.").font(.caption) }
                    }
                }
                Section("Target") {
                    Stepper("\(sets) sets", value: $sets, in: 1...20)
                    if exercise.isTimed {
                        Stepper("\(seconds) seconds", value: $seconds, in: 5...7200, step: seconds < 120 ? 5 : 60)
                    } else {
                        Stepper("\(reps) reps", value: $reps, in: 1...200)
                    }
                }
                AsyncButton(title: "Add", disabled: !toDay && groupID == nil) { try await add() }
            }
            .toolbar { Button("Cancel") { dismiss() } }
            .task {
                toDay = group == nil
                day = date ?? Date()
                groups = (try? await Backend.groups()) ?? []
                groupID = group?.id
            }
        }
    }

    private func add() async throws {
        let r: Int? = exercise.isTimed ? nil : reps
        let s: Int? = exercise.isTimed ? seconds : nil
        if toDay {
            let key = Day.key(day)
            let last = try await Backend.days(from: key, to: key).map(\.position).max() ?? -1
            try await Backend.insert("day_items", [DayItem(day: key, label: "", exercise_id: exercise.id,
                                                          position: last + 1, sets: sets, reps: r, seconds: s)])
        } else if let groupID {
            let last = try await Backend.items(in: groupID).map(\.position).max() ?? -1
            try await Backend.insert("group_items", [GroupItem(group_id: groupID, exercise_id: exercise.id,
                                                              position: last + 1, sets: sets, reps: r, seconds: s)])
        }
        dismiss()
    }
}
