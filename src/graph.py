"""
LangGraph graph definition for EV Factory.

Pipeline:
  START → config_loader → phone_provisioner → image_generator
       → content_generator → [M1: content_review]
       → template_assembler → build_verifier → [build retry loop, max 3]
       → [M2: build_review] → deployer → [deploy retry loop]
       → [M3: deploy_review] → END
"""

from __future__ import annotations

from langgraph.graph import END, START, StateGraph

from src.state import GraphState
from src.nodes.config_loader import config_loader as load_config
from src.nodes.phone_provisioner import phone_provisioner as provision_phone
from src.nodes.content_generator import content_generator as generate_content
from src.nodes.image_generator import image_generator as generate_images
from src.nodes.template_assembler import template_assembler as assemble_template
from src.nodes.build_verifier import build_verifier as verify_build
import src.nodes.deployer as deployer_module
import src.nodes.milestone_handler as milestone_module


# ── Milestone wrapper nodes ─────────────────────────────────────────

def milestone_content_review(state: GraphState) -> GraphState:
    state_update = {"current_milestone": "content_review"}
    merged = {**state, **state_update}
    return milestone_module.milestone_handler(merged)


def milestone_build_review(state: GraphState) -> GraphState:
    state_update = {"current_milestone": "build_review"}
    merged = {**state, **state_update}
    return milestone_module.milestone_handler(merged)


def milestone_deploy_review(state: GraphState) -> GraphState:
    state_update = {"current_milestone": "deploy_review"}
    merged = {**state, **state_update}
    return milestone_module.milestone_handler(merged)


# ── Conditional edge functions ──────────────────────────────────────

def should_continue_after_content(state: GraphState) -> str:
    if state.get("milestone_approved", False):
        return "template_assembler"
    return "end"


def should_retry_build(state: GraphState) -> str:
    build_result = state.get("build_result", {})
    retries = state.get("build_retries", 0)
    if build_result.get("success"):
        return "milestone_build_review"
    if retries < 3:
        return "build_verifier"
    return "milestone_build_review"


def should_continue_after_build(state: GraphState) -> str:
    if state.get("milestone_approved", False):
        return "deployer"
    return "end"


def should_retry_deploy(state: GraphState) -> str:
    live_url = state.get("live_url", "")
    retries = state.get("deploy_retries", 0)
    if live_url:
        return "milestone_deploy_review"
    if retries < 2:
        return "deployer"
    return "milestone_deploy_review"


# ── Graph construction ──────────────────────────────────────────────

def build_graph() -> StateGraph:
    graph = StateGraph(GraphState)

    graph.add_node("config_loader", load_config)
    graph.add_node("phone_provisioner", provision_phone)
    graph.add_node("content_generator", generate_content)
    graph.add_node("image_generator", generate_images)
    graph.add_node("milestone_content_review", milestone_content_review)
    graph.add_node("template_assembler", assemble_template)
    graph.add_node("build_verifier", verify_build)
    graph.add_node("milestone_build_review", milestone_build_review)
    graph.add_node("deployer", deployer_module.deployer)
    graph.add_node("milestone_deploy_review", milestone_deploy_review)

    graph.add_edge(START, "config_loader")
    graph.add_edge("config_loader", "phone_provisioner")
    graph.add_edge("phone_provisioner", "image_generator")
    graph.add_edge("image_generator", "content_generator")
    graph.add_edge("content_generator", "milestone_content_review")

    graph.add_conditional_edges(
        "milestone_content_review",
        should_continue_after_content,
        {"template_assembler": "template_assembler", "end": END},
    )

    graph.add_edge("template_assembler", "build_verifier")

    graph.add_conditional_edges(
        "build_verifier",
        should_retry_build,
        {"milestone_build_review": "milestone_build_review", "build_verifier": "build_verifier"},
    )

    graph.add_conditional_edges(
        "milestone_build_review",
        should_continue_after_build,
        {"deployer": "deployer", "end": END},
    )

    graph.add_conditional_edges(
        "deployer",
        should_retry_deploy,
        {"milestone_deploy_review": "milestone_deploy_review", "deployer": "deployer"},
    )

    graph.add_edge("milestone_deploy_review", END)

    return graph


def compile_graph():
    """Build and compile the graph, returning a runnable."""
    graph = build_graph()
    return graph.compile()
