import SwiftUI

struct GroupsView: View {
    @State var groups: [WorkoutGroup] = []
    @State var creating = false

    var body: some View {
        NavigationStack {
            IronList {
                // Groups made together stay together.
                ForEach(splitNames, id: \.self) { split in
                    let members = groups.filter { $0.split_name == split }
                    Section(split.isEmpty ? "My groups" : split) {
                        ForEach(members) { group in
                            NavigationLink(group.name) { GroupDetailView(group: group) }
                        }
                        .onDelete { offsets in
                            let doomed = offsets.map { members[$0] }
                            Task {
                                for g in doomed { try? await Backend.delete("workout_groups", id: g.id) }
                                await load()
                            }
                        }
                    }
                }
            }
            .overlay { if groups.isEmpty { ContentUnavailableView("No groups yet", systemImage: "square.stack.3d.up", description: Text("Tap + and pick a template.")) } }
            .navigationTitle("Groups")
            .toolbar { Button("New group", systemImage: "plus") { creating = true } }
            .sheet(isPresented: $creating, onDismiss: { Task { await load() } }) { NewGroupView() }
            .task { await load() }
        }
    }

    private var splitNames: [String] { Array(Set(groups.map(\.split_name))).sorted() }

    private func load() async { groups = (try? await Backend.groups()) ?? groups }
}

struct NewGroupView: View {
    @EnvironmentObject var auth: AuthStore
    @Environment(\.dismiss) var dismiss
    @State var name = ""
    @State var suggest = true

    var body: some View {
        NavigationStack {
            IronList {
                Section {
                    Toggle("Fill with suggested exercises", isOn: $suggest)
                }
                Section("Whole split (makes every group at once)") {
                    ForEach(SplitTemplate.all) { split in
                        AsyncButton(title: split.title) {
                            for part in split.parts { try await create(part, split: split.title) }
                            dismiss()
                        }
                    }
                }
                Section("Or one group") {
                    TextField("Name (optional)", text: $name)
                    ForEach(GroupTemplate.all) { template in
                        AsyncButton(title: template.title) {
                            try await create(template.id, split: "")
                            dismiss()
                        }
                    }
                }
            }
            .navigationTitle("New group")
            .toolbar { Button("Cancel") { dismiss() } }
        }
    }

    private func create(_ templateID: String, split: String) async throws {
        guard let template = GroupTemplate.all.first(where: { $0.id == templateID }) else { return }
        let title = split.isEmpty && !name.isEmpty ? String(name.prefix(60)) : template.title
        let group = WorkoutGroup(name: title, category: template.id, split_name: split)
        try await Backend.insert("workout_groups", [group])
        if suggest, let profile = auth.profile {
            let picks = PlanGenerator.exercises(for: templateID, profile: profile)
            try await Backend.insert("group_items", picks.enumerated().map { i, x in
                GroupItem(group_id: group.id, exercise_id: x.exerciseID, position: i,
                          sets: x.sets, reps: x.reps, seconds: x.seconds)
            })
        }
    }
}

struct GroupDetailView: View {
    let group: WorkoutGroup
    @State var items: [GroupItem] = []
    @State var scheduling = false

    var body: some View {
        IronList {
            Section {
                ForEach(items) { item in
                    LabeledContent(ExerciseLibrary.name(item.exercise_id),
                                   value: targetText(sets: item.sets, reps: item.reps, seconds: item.seconds))
                }
                .onDelete { offsets in
                    let doomed = offsets.map { items[$0] }
                    Task {
                        for x in doomed { try? await Backend.delete("group_items", id: x.id) }
                        await load()
                    }
                }
                NavigationLink { LibraryView(group: group) } label: { Label("Add exercises", systemImage: "dumbbell.fill").font(Theme.title(16)).foregroundStyle(Theme.brass) }
            }
            Button("Put this group on a day") { scheduling = true }
                .buttonStyle(.barbell).disabled(items.isEmpty)
        }
        .navigationTitle(group.name)
        .sheet(isPresented: $scheduling) { ScheduleGroupView(group: group, items: items) }
        .onAppear { Task { await load() } }
    }

    private func load() async { items = (try? await Backend.items(in: group.id)) ?? items }
}

struct ScheduleGroupView: View {
    let group: WorkoutGroup
    let items: [GroupItem]
    @Environment(\.dismiss) var dismiss
    @State var day = Date()
    @State var weeks = 1

    var body: some View {
        NavigationStack {
            IronForm {
                DatePicker("Date", selection: $day, displayedComponents: .date).datePickerStyle(.graphical)
                Stepper("Repeat weekly: \(weeks) week(s)", value: $weeks, in: 1...12)
                AsyncButton(title: "Add to calendar") {
                    var rows: [DayItem] = []
                    for week in 0..<weeks {
                        let key = Day.key(Day.add(week * 7, to: day))
                        let start = (try await Backend.days(from: key, to: key).map(\.position).max() ?? -1) + 1
                        rows += items.enumerated().map { i, x in
                            DayItem(day: key, label: group.name, exercise_id: x.exercise_id, position: start + i,
                                    sets: x.sets, reps: x.reps, seconds: x.seconds)
                        }
                    }
                    try await Backend.insert("day_items", rows)
                    dismiss()
                }
            }
            .navigationTitle(group.name)
            .toolbar { Button("Cancel") { dismiss() } }
        }
    }
}
